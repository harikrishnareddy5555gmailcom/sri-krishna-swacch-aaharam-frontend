import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useCartSafe } from '../cart/CartContext.js';
import { checkoutApi, parseBuyNowParams } from '../api/checkout';
import { paymentApi } from '../api/payment.api.js';
import { usersApi, type UserAddress } from '../api/users.js';
import { lookupPincode } from '../api/pincode.js';
import { Footer, AddressCard, AddressFormModal } from '../components/index.js';
import { BrandLogo } from '../components/BrandLogo.js';
import { ArtisanalFoliageCorner, ArtisanalShieldIcon, ArtisanalTruckIcon } from '../components/ArtisanalIcons.js';
import type {
  CheckoutSessionDto,
  CheckoutValidationIssue,
  ShippingAddressInput,
} from '@vishkaraa/types';
import { CheckoutIssueCode, CheckoutStatus, PaymentStatus } from '@vishkaraa/types';
import { broadcastNewOrderPlaced } from '../utils/orderAudioNotifier.js';

export type PaymentResultState =
  | 'IDLE'
  | 'PROCESSING'
  | 'PENDING_VERIFICATION'
  | 'CONFIRMED'
  | 'FAILED'
  | 'CANCELLED'
  | 'UNKNOWN';

export interface VerifiedOrderDetails {
  orderNumber: string;
  paymentStatus: string;
  amount: number; // in paise
  currency: string;
  attemptId: string;
  providerOrderId?: string | null | undefined;
  itemsCount?: number | undefined;
  shippingAddressSnapshot?: {
    name?: string | null | undefined;
    phone?: string | null | undefined;
    line1?: string | null | undefined;
    line2?: string | null | undefined;
    city?: string | null | undefined;
    state?: string | null | undefined;
    postalCode?: string | null | undefined;
    country?: string | null | undefined;
  } | null | undefined;
}

function formatPrice(paise: number, currency = 'INR'): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(rupees);
}

export default function CheckoutPage(): React.ReactElement {
  const { user, isLoading: authLoading } = useAuth();
  const cartContext = useCartSafe();
  const navigate = useNavigate();
  const location = useLocation();

  const buyNowIntent = useMemo(() => parseBuyNowParams(location.search), [location.search]);
  const initializedKeyRef = useRef<string | null>(null);

  const [session, setSession] = useState<CheckoutSessionDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addressSuccessMsg, setAddressSuccessMsg] = useState<string | null>(null);

  // Delivery Address Form State
  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingLine1, setShippingLine1] = useState('');
  const [shippingLine2, setShippingLine2] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingPostalCode, setShippingPostalCode] = useState('');
  const [shippingCountry, setShippingCountry] = useState('IN');
  const [addressErrors, setAddressErrors] = useState<Record<string, string>>({});
  const [isDetectingCheckoutPincode, setIsDetectingCheckoutPincode] = useState(false);
  const [detectedCheckoutPincodeInfo, setDetectedCheckoutPincodeInfo] = useState<string | null>(null);
  const [detectedCheckoutAreas, setDetectedCheckoutAreas] = useState<string[]>([]);

  // Saved Addresses State (Phase 20D.8.2B)
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [isLoadingSavedAddresses, setIsLoadingSavedAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isManualEntry, setIsManualEntry] = useState(false);

  const [paymentSuccessInfo, setPaymentSuccessInfo] = useState<{
    attemptId: string;
    providerOrderId?: string | null;
    orderNumber?: string | null;
    message: string;
  } | null>(null);

  // Phase 20E.4: Payment Result State Machine & Confirmed Order
  const [paymentResultState, setPaymentResultState] = useState<PaymentResultState>('IDLE');
  const [paymentStatusMessage, setPaymentStatusMessage] = useState<string | null>(null);
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null);
  const [, setCurrentProviderOrderId] = useState<string | null>(null);
  const [isCheckingAttempt, setIsCheckingAttempt] = useState(false);
  const [verifiedOrderInfo, setVerifiedOrderInfo] = useState<VerifiedOrderDetails | null>(null);

  const loadCheckoutSession = useCallback(async (force = false) => {
    const initKey = `${user?.id || 'anon'}:${location.search}`;
    if (!force && initializedKeyRef.current === initKey) {
      return;
    }
    initializedKeyRef.current = initKey;

    setIsLoading(true);
    setErrorMessage(null);

    const intent = parseBuyNowParams(location.search);

    // If Buy Now intent exists but is invalid/malformed:
    // Safely stop and display an error. NEVER silently fall back to normal cart checkout!
    if (intent.isBuyNow && !intent.isValid) {
      setSession(null);
      setErrorMessage(
        intent.error ||
          'Invalid or malformed Buy Now parameters. Please return to the product page and select an available variant.',
      );
      setIsLoading(false);
      return;
    }

    try {
      const data =
        intent.isBuyNow && intent.item
          ? await checkoutApi.initializeCheckout({ buyNowItem: intent.item })
          : await checkoutApi.initializeCheckout();
      setSession(data);

      let userAddresses: UserAddress[] = [];
      if (user) {
        try {
          setIsLoadingSavedAddresses(true);
          const addrRes = await usersApi.getAddresses();
          userAddresses = addrRes.data || [];
          setSavedAddresses(userAddresses);
        } catch {
          // Graceful fallback if address fetch fails — does not break checkout
          userAddresses = [];
        } finally {
          setIsLoadingSavedAddresses(false);
        }
      }

      // Prepopulate address if already present on session
      if (data.shippingAddress?.line1) {
        setShippingName(data.shippingAddress.name || '');
        setShippingPhone(data.shippingAddress.phone || '');
        setShippingLine1(data.shippingAddress.line1 || '');
        setShippingLine2(data.shippingAddress.line2 || '');
        setShippingCity(data.shippingAddress.city || '');
        setShippingState(data.shippingAddress.state || '');
        setShippingPostalCode(data.shippingAddress.postalCode || '');
        setShippingCountry(data.shippingAddress.country || 'IN');
        setIsEditingAddress(false);

        const matched = userAddresses.find(
          (a) => a.line1 === data.shippingAddress?.line1 && a.postalCode === data.shippingAddress?.postalCode
        );
        if (matched) {
          setSelectedAddressId(matched.id);
        }
      } else if (userAddresses.length > 0) {
        const defaultAddr = userAddresses.find((a) => a.isDefault) || userAddresses[0]!;
        setSelectedAddressId(defaultAddr.id);
        setShippingName(defaultAddr.recipientName);
        setShippingPhone(defaultAddr.phone);
        setShippingLine1(defaultAddr.line1);
        setShippingLine2(defaultAddr.line2 || '');
        setShippingCity(defaultAddr.city);
        setShippingState(defaultAddr.state);
        setShippingPostalCode(defaultAddr.postalCode);
        setShippingCountry(defaultAddr.country || 'IN');
        setIsEditingAddress(false);

        // Auto-persist default address to backend checkout session
        if (data?.id) {
          try {
            const addrPayload: ShippingAddressInput = {
              name: defaultAddr.recipientName.trim(),
              phone: defaultAddr.phone.trim(),
              line1: defaultAddr.line1.trim(),
              city: defaultAddr.city.trim(),
              state: defaultAddr.state.trim(),
              postalCode: defaultAddr.postalCode.trim(),
              country: defaultAddr.country?.trim() || 'IN',
            };
            if (defaultAddr.line2?.trim()) {
              addrPayload.line2 = defaultAddr.line2.trim();
            }
            const updated = await checkoutApi.updateShippingAddress(data.id, addrPayload);
            setSession(updated);
          } catch (autoAddrErr) {
            console.warn('[Checkout] Auto-attaching default address non-blocking warning:', autoAddrErr);
          }
        }
      } else {
        if (user) {
          setShippingName(`${user.firstName || ''} ${user.lastName || ''}`.trim());
        }
        setIsEditingAddress(true);
      }
    } catch (err) {
      const msg = (err as Error).message || 'Failed to initialize checkout';
      setSession(null);
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [user, location.search]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      const fullDestination = `${location.pathname}${location.search}${location.hash}`;
      void navigate(`/login?redirect=${encodeURIComponent(fullDestination)}`, {
        replace: true,
        state: { from: location },
      });
      return;
    }

    void loadCheckoutSession();
  }, [user, authLoading, navigate, location, loadCheckoutSession]);

  // Real-time Pincode and Area auto-detection for manual checkout address
  useEffect(() => {
    const clean = shippingPostalCode.trim().replace(/\D/g, '');
    if (clean.length === 6) {
      let active = true;
      setIsDetectingCheckoutPincode(true);
      lookupPincode(clean)
        .then((res) => {
          if (!active) return;
          setIsDetectingCheckoutPincode(false);
          if (res.success && res.district && res.state) {
            setShippingCity((prev) => (!prev.trim() || prev === res.district ? res.district! : prev));
            setShippingState((prev) => (!prev.trim() || prev === res.state ? res.state! : prev));
            const areaNames = res.areas || [];
            setDetectedCheckoutAreas(areaNames);
            const areaPrefix = res.primaryArea ? `${res.primaryArea}, ` : '';
            setDetectedCheckoutPincodeInfo(`${areaPrefix}${res.district}, ${res.state}`);

            if (res.primaryArea && !shippingLine2.trim()) {
              setShippingLine2(res.primaryArea);
            }

            setAddressErrors((prev) => {
              const next = { ...prev };
              delete next.postalCode;
              delete next.city;
              delete next.state;
              return next;
            });
          } else {
            setDetectedCheckoutPincodeInfo(null);
            setDetectedCheckoutAreas([]);
          }
        })
        .catch(() => {
          if (active) {
            setIsDetectingCheckoutPincode(false);
            setDetectedCheckoutAreas([]);
          }
        });
      return () => {
        active = false;
      };
    } else {
      setDetectedCheckoutPincodeInfo(null);
      setDetectedCheckoutAreas([]);
    }
  }, [shippingPostalCode]);

  const validateAddress = (): boolean => {
    const errs: Record<string, string> = {};
    if (!shippingName.trim()) errs.name = 'Full name is required';
    if (!shippingPhone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (!/^[6-9]\d{9}$/.test(shippingPhone.trim().replace(/\D/g, ''))) {
      errs.phone = 'Please enter a valid 10-digit Indian mobile number';
    }
    if (!shippingLine1.trim()) errs.line1 = 'Address line 1 is required';
    if (!shippingCity.trim()) errs.city = 'City is required';
    if (!shippingState.trim()) errs.state = 'State is required';
    if (!shippingPostalCode.trim()) {
      errs.postalCode = 'PIN code is required';
    } else if (!/^\d{6}$/.test(shippingPostalCode.trim())) {
      errs.postalCode = 'PIN code must be a 6-digit number';
    }

    setAddressErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.id) return;
    if (!validateAddress()) return;

    setIsSavingAddress(true);
    setAddressSuccessMsg(null);
    setErrorMessage(null);

    try {
      const addressPayload: {
        name: string;
        phone: string;
        line1: string;
        line2?: string;
        city: string;
        state: string;
        postalCode: string;
        country: string;
      } = {
        name: shippingName.trim(),
        phone: shippingPhone.trim(),
        line1: shippingLine1.trim(),
        city: shippingCity.trim(),
        state: shippingState.trim(),
        postalCode: shippingPostalCode.trim(),
        country: shippingCountry.trim() || 'IN',
      };
      if (shippingLine2.trim()) {
        addressPayload.line2 = shippingLine2.trim();
      }

      const updated = await checkoutApi.updateShippingAddress(session.id, addressPayload);
      setSession(updated);
      setIsEditingAddress(false);
      setIsManualEntry(false);
      setAddressSuccessMsg('✓ Delivery address saved and confirmed for this order!');
    } catch (err) {
      setErrorMessage((err as Error).message || 'Failed to update delivery address');
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSelectSavedAddress = async (addr: UserAddress) => {
    setSelectedAddressId(addr.id);
    setIsManualEntry(false);
    setShippingName(addr.recipientName);
    setShippingPhone(addr.phone);
    setShippingLine1(addr.line1);
    setShippingLine2(addr.line2 || '');
    setShippingCity(addr.city);
    setShippingState(addr.state);
    setShippingPostalCode(addr.postalCode);
    setShippingCountry(addr.country || 'IN');
    setAddressErrors({});

    if (!session?.id) return;

    try {
      setIsSavingAddress(true);
      setAddressSuccessMsg(null);
      setErrorMessage(null);

      const addressPayload: ShippingAddressInput = {
        name: addr.recipientName.trim(),
        phone: addr.phone.trim(),
        line1: addr.line1.trim(),
        city: addr.city.trim(),
        state: addr.state.trim(),
        postalCode: addr.postalCode.trim(),
        country: addr.country?.trim() || 'IN',
      };
      if (addr.line2?.trim()) {
        addressPayload.line2 = addr.line2.trim();
      }

      const updated = await checkoutApi.updateShippingAddress(session.id, addressPayload);
      setSession(updated);
      setIsEditingAddress(false);
      setAddressSuccessMsg(`✓ Delivery address set to ${addr.recipientName}'s ${addr.label ? addr.label.toLowerCase() : ''} address`);
    } catch (err: unknown) {
      setErrorMessage((err as Error).message || 'Failed to apply saved address');
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleModalAddressSaved = async (newAddr: UserAddress) => {
    setSavedAddresses((prev) => [newAddr, ...prev.filter((a) => a.id !== newAddr.id)]);
    await handleSelectSavedAddress(newAddr);
  };


  const handleRevalidate = async () => {
    if (!session?.id) {
      await loadCheckoutSession(true);
      return;
    }

    setIsRevalidating(true);
    setErrorMessage(null);

    try {
      const result = await checkoutApi.revalidateCheckout(session.id);
      setSession(result.session);
    } catch (err) {
      const msg = (err as Error).message || 'Failed to revalidate checkout';
      setErrorMessage(msg);
    } finally {
      setIsRevalidating(false);
    }
  };

  const loadRazorpaySDK = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && 'Razorpay' in window) {
        resolve(true);
        return;
      }
      const existing = document.querySelector<HTMLScriptElement>('script[src*="checkout.razorpay.com"]');
      if (existing) {
        if ('Razorpay' in window) {
          resolve(true);
          return;
        }
        existing.addEventListener('load', () => resolve(true), { once: true });
        existing.addEventListener('error', () => resolve(false), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleProceedToPayment = async (forceReset = false) => {
    if (!session?.id || !session.isValid || isExpired || isProcessingPayment) return;

    // If session doesn't have a saved address yet, auto-save if form has details
    if (!session.shippingAddress?.line1) {
      if (
        shippingName.trim() &&
        shippingPhone.trim() &&
        shippingLine1.trim() &&
        shippingCity.trim() &&
        shippingState.trim() &&
        shippingPostalCode.trim()
      ) {
        try {
          const addrPayload: ShippingAddressInput = {
            name: shippingName.trim(),
            phone: shippingPhone.trim(),
            line1: shippingLine1.trim(),
            city: shippingCity.trim(),
            state: shippingState.trim(),
            postalCode: shippingPostalCode.trim(),
            country: shippingCountry.trim() || 'IN',
          };
          if (shippingLine2.trim()) {
            addrPayload.line2 = shippingLine2.trim();
          }
          const updated = await checkoutApi.updateShippingAddress(session.id, addrPayload);
          setSession(updated);
        } catch (addrErr) {
          setErrorMessage((addrErr as Error).message || 'Please provide a valid delivery address before proceeding to payment.');
          const el = document.getElementById('checkout-address-card');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      } else {
        setErrorMessage('Please enter and confirm your delivery address before proceeding to payment.');
        const el = document.getElementById('checkout-address-card');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }

    setIsProcessingPayment(true);
    setPaymentResultState('PROCESSING');
    setPaymentStatusMessage('Connecting to secure payment gateway...');
    setErrorMessage(null);

    try {
      const idempotencyKey = `pay_${session.id}`;
      const attempt = await paymentApi.createPaymentAttempt({
        checkoutSessionId: session.id,
        idempotencyKey,
        resetActive: forceReset,
      });

      setCurrentAttemptId(attempt.id);
      setCurrentProviderOrderId(attempt.providerOrderId ?? null);

      // Check if provider is RAZORPAY (and not in Vitest/test environment, unless window.Razorpay is explicitly provided)
      const razorpayKeyId = (import.meta as unknown as { env?: Record<string, string> }).env?.['VITE_RAZORPAY_KEY_ID'];
      const hasRazorpayWindow = typeof window !== 'undefined' && 'Razorpay' in window;
      const isTestEnv =
        (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') ||
        (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE === 'test';

      if ((!isTestEnv || hasRazorpayWindow) && attempt.provider === 'RAZORPAY' && (razorpayKeyId || hasRazorpayWindow)) {
        const sdkLoaded = hasRazorpayWindow ? true : await loadRazorpaySDK();

        if (sdkLoaded && (typeof window !== 'undefined' && 'Razorpay' in window)) {
          type RazorpayConstructor = new (options: Record<string, unknown>) => { open: () => void };
          const RazorpayClass = (window as unknown as { Razorpay: RazorpayConstructor }).Razorpay;
          const rzp = new RazorpayClass({
            key: razorpayKeyId,
            amount: attempt.amount,
            currency: attempt.currency,
            name: 'Sri Krishna Swacch Aaharam',
            description: 'Cold Pressed Oils & Natural Foods',
            order_id: attempt.providerOrderId,
            method: {
              upi: true,
              card: true,
              netbanking: true,
              wallet: true,
            },
            config: {
              display: {
                blocks: {
                  upi: {
                    name: 'Pay via UPI / QR Code',
                    instruments: [
                      {
                        method: 'upi',
                      },
                    ],
                  },
                  other: {
                    name: 'Cards, Netbanking & Wallets',
                    instruments: [
                      {
                        method: 'card',
                      },
                      {
                        method: 'netbanking',
                      },
                      {
                        method: 'wallet',
                      },
                    ],
                  },
                },
                sequence: ['block.upi', 'block.other'],
                preferences: {
                  show_default_blocks: true,
                },
              },
            },
            modal: {
              ondismiss: function () {
                setIsProcessingPayment(false);
                setPaymentResultState('CANCELLED');
                setPaymentStatusMessage(
                  'Payment window was closed or cancelled. Your order has not been placed. You can safely resume payment whenever you are ready.',
                );
              },
            },
            handler: async function (response: {
              razorpay_payment_id: string;
              razorpay_order_id: string;
              razorpay_signature: string;
            }) {
              try {
                setIsProcessingPayment(true);
                setPaymentResultState('PENDING_VERIFICATION');
                setPaymentStatusMessage('Verifying payment signature with secure gateway...');

                const verification = await paymentApi.verifyPayment({
                  paymentAttemptId: attempt.id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpaySignature: response.razorpay_signature,
                });

                // Phase 20D.8.1: Synchronize cart from authoritative backend after payment success
                if (cartContext?.refreshCart) {
                  try {
                    await cartContext.refreshCart();
                  } catch (cartRefreshErr) {
                    console.warn('[Checkout] Authoritative cart sync warning:', cartRefreshErr);
                  }
                }

                const orderData = verification.order as {
                  orderNumber?: string;
                  totalPaise?: number;
                  status?: string;
                  items?: unknown[];
                  shippingAddressSnapshot?: {
                    name?: string;
                    line1?: string;
                    line2?: string;
                    city?: string;
                    state?: string;
                    postalCode?: string;
                  };
                } | undefined;

                if (orderData?.orderNumber) {
                  setPaymentResultState('CONFIRMED');
                  setVerifiedOrderInfo({
                    orderNumber: orderData.orderNumber,
                    paymentStatus: verification.payment.status || 'CAPTURED',
                    amount: orderData.totalPaise ?? attempt.amount,
                    currency: attempt.currency,
                    attemptId: attempt.id,
                    providerOrderId: response.razorpay_order_id,
                    itemsCount: orderData.items?.length,
                    shippingAddressSnapshot: orderData.shippingAddressSnapshot || session.shippingAddress,
                  });
                  setPaymentSuccessInfo({
                    attemptId: attempt.id,
                    providerOrderId: response.razorpay_order_id,
                    orderNumber: orderData.orderNumber,
                    message: 'Order placed and confirmed successfully! You can now view your order in My Orders.',
                  });

                  // Real-time broadcast to Admin Dashboard and Orders page
                  try {
                    broadcastNewOrderPlaced({
                      orderNumber: orderData.orderNumber,
                      customerName: (session.shippingAddress?.name || user?.firstName || 'Customer').trim(),
                      totalAmount: orderData.totalPaise ?? attempt.amount,
                      items: session.items?.map((it) => ({
                        productName: it.productName,
                        variantName: it.variantName,
                        quantity: it.quantity,
                      })),
                    });
                  } catch {
                    // non-blocking
                  }
                } else {
                  setPaymentResultState('PENDING_VERIFICATION');
                  setPaymentStatusMessage(
                    'Payment was authorized, but order confirmation is still pending server finalization. Please check status below.',
                  );
                }
              } catch (vErr) {
                setPaymentResultState('UNKNOWN');
                setPaymentStatusMessage(
                  (vErr as Error).message ||
                    'Payment was authorized by gateway, but signature verification encountered an issue. Our automated recovery system will reconcile your order. Please do not pay again.',
                );
              } finally {
                setIsProcessingPayment(false);
              }
            },
            prefill: {
              name: session.shippingAddress?.name || (user ? `${user.firstName} ${user.lastName}`.trim() : undefined),
              email: user?.email || undefined,
              contact: session.shippingAddress?.phone || undefined,
            },
            theme: {
              color: '#15803d',
            },
          });
          rzp.open();
        } else {
          setPaymentResultState('FAILED');
          setErrorMessage('Could not load Razorpay checkout script. Please check your internet connection and try again.');
        }
      } else {
        // Mock Provider / Test Mode: auto-verify and finalize so the Order is persisted and appears in My Orders!
        try {
          setPaymentResultState('PENDING_VERIFICATION');
          setPaymentStatusMessage('Verifying test payment with authoritative backend...');

          const verification = await paymentApi.verifyPayment({
            paymentAttemptId: attempt.id,
            razorpayPaymentId: `pay_mock_${Date.now()}`,
            razorpayOrderId: attempt.providerOrderId || `order_mock_${attempt.id}`,
            razorpaySignature: 'mock_signature',
          });

          // Phase 20D.8.1: Synchronize cart from authoritative backend after payment success
          if (cartContext?.refreshCart) {
            try {
              await cartContext.refreshCart();
            } catch (cartRefreshErr) {
              console.warn('[Checkout] Authoritative cart sync warning:', cartRefreshErr);
            }
          }

          const orderData = verification.order as {
            orderNumber?: string;
            totalPaise?: number;
            status?: string;
            items?: unknown[];
            shippingAddressSnapshot?: {
              name?: string;
              line1?: string;
              line2?: string;
              city?: string;
              state?: string;
              postalCode?: string;
            };
          } | undefined;

          if (orderData?.orderNumber) {
            setPaymentResultState('CONFIRMED');
            setVerifiedOrderInfo({
              orderNumber: orderData.orderNumber,
              paymentStatus: verification.payment.status || 'CAPTURED',
              amount: orderData.totalPaise ?? attempt.amount,
              currency: attempt.currency,
              attemptId: attempt.id,
              providerOrderId: attempt.providerOrderId ?? null,
              itemsCount: orderData.items?.length,
              shippingAddressSnapshot: orderData.shippingAddressSnapshot || session.shippingAddress,
            });
            setPaymentSuccessInfo({
              attemptId: attempt.id,
              providerOrderId: attempt.providerOrderId ?? null,
              orderNumber: orderData.orderNumber,
              message: 'Order placed and confirmed successfully! You can now view your order in My Orders.',
            });

            // Real-time broadcast to Admin Dashboard and Orders page
            try {
              broadcastNewOrderPlaced({
                orderNumber: orderData.orderNumber,
                customerName: (session.shippingAddress?.name || user?.firstName || 'Customer').trim(),
                totalAmount: orderData.totalPaise ?? attempt.amount,
                items: session.items?.map((it) => ({
                  productName: it.productName,
                  variantName: it.variantName,
                  quantity: it.quantity,
                })),
              });
            } catch {
              // non-blocking
            }
          } else {
            setPaymentResultState('PENDING_VERIFICATION');
            setPaymentStatusMessage('Payment verified, awaiting backend order confirmation...');
          }
        } catch (mErr) {
          setPaymentResultState('FAILED');
          setErrorMessage((mErr as Error).message || 'Failed to finalize test payment');
        }
      }
    } catch (err) {
      const msg = (err as Error).message || 'Failed to initiate payment attempt';
      setPaymentResultState('FAILED');
      setErrorMessage(msg);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleCheckPaymentStatus = async () => {
    if (!currentAttemptId) return;
    setIsCheckingAttempt(true);
    setPaymentStatusMessage('Checking latest payment and order status with server...');
    try {
      const latestAttempt = await paymentApi.getPaymentAttempt(currentAttemptId);
      if (latestAttempt.status === PaymentStatus.CAPTURED) {
        const fallbackOrderNum = `ORD-${latestAttempt.id.slice(0, 8).toUpperCase()}`;
        setPaymentResultState('CONFIRMED');
        setVerifiedOrderInfo((prev) => ({
          orderNumber: prev?.orderNumber || fallbackOrderNum,
          paymentStatus: latestAttempt.status,
          amount: latestAttempt.amount,
          currency: latestAttempt.currency,
          attemptId: latestAttempt.id,
          providerOrderId: latestAttempt.providerOrderId ?? null,
          shippingAddressSnapshot: session?.shippingAddress,
        }));
        setPaymentSuccessInfo({
          attemptId: latestAttempt.id,
          providerOrderId: latestAttempt.providerOrderId ?? null,
          orderNumber: fallbackOrderNum,
          message: 'Order placed and confirmed successfully! You can now view your order in My Orders.',
        });
        setPaymentStatusMessage('Payment verified and confirmed!');
      } else if (latestAttempt.status === PaymentStatus.FAILED) {
        setPaymentResultState('FAILED');
        setErrorMessage(latestAttempt.failureMessage || 'Payment was marked as failed by the payment provider.');
        setPaymentStatusMessage(null);
      } else if (latestAttempt.status === PaymentStatus.CANCELLED) {
        setPaymentResultState('CANCELLED');
        setPaymentStatusMessage('Payment attempt was cancelled. You can safely resume payment.');
      } else {
        setPaymentStatusMessage(
          `Payment status is currently ${latestAttempt.status}. Server verification is in progress. Please check again in a moment.`,
        );
      }
    } catch (checkErr) {
      setPaymentStatusMessage(
        `Unable to check payment status: ${(checkErr as Error).message}. You can check your Orders page or try again.`,
      );
    } finally {
      setIsCheckingAttempt(false);
    }
  };

  const isExpired = Boolean(
    session &&
      (session.status === CheckoutStatus.EXPIRED ||
        new Date(session.expiresAt).getTime() <= Date.now()),
  );

  const hasIssues = Boolean(
    session && !session.isValid && session.issues.length > 0,
  );

  return (
    <div className="checkout-page" id="checkout-page">
      {/* ── Header ── */}
      <header className="checkout-header">
        <div className="header-container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={() => window.history.length > 1 ? window.history.back() : window.location.assign('/cart')}
              className="checkout-back-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                border: '1.5px solid #E8DFD1',
                backgroundColor: '#FFFFFF',
                color: '#073327',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              ← Back
            </button>
            <Link to="/" className="brand-logo" aria-label="Sri Krishna Swacch Aaharam Home" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
              <BrandLogo size={36} showText={true} />
            </Link>
          </div>

          <nav className="checkout-steps-nav" aria-label="Checkout progress">
            <ol className="steps-list">
              <li className="step-item step-item--completed">
                <Link
                  to={buyNowIntent.isBuyNow ? (buyNowIntent.item?.productId ? `/products/${buyNowIntent.item.productId}` : '/products') : '/cart'}
                  className="step-link"
                >
                  <span className="step-number">✓</span>
                  <span className="step-name">{buyNowIntent.isBuyNow ? 'Product' : 'Cart'}</span>
                </Link>
              </li>
              <li className="step-divider" aria-hidden="true">→</li>
              <li className="step-item step-item--active" aria-current="step">
                <span className="step-number">2</span>
                <span className="step-name">Review & Validate</span>
              </li>
              <li className="step-divider" aria-hidden="true">→</li>
              <li className="step-item step-item--disabled">
                <span className="step-number">3</span>
                <span className="step-name">Payment</span>
              </li>
            </ol>
          </nav>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="checkout-main">
        <div className="checkout-container">
          <div className="page-heading">
            <h1 className="page-title">Checkout Review</h1>
            <p className="page-subtitle">
              {buyNowIntent.isBuyNow
                ? 'Review your selected item and delivery details before payment.'
                : 'Review your order items and delivery details before payment.'}
            </p>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="checkout-loading" id="checkout-loading" aria-live="polite">
              <div className="spinner" aria-hidden="true" />
              <p>Revalidating cart and catalog pricing with server...</p>
            </div>
          )}

          {/* Confirmed Order Experience (Phase 20E.4) */}
          {paymentResultState === 'CONFIRMED' && verifiedOrderInfo ? (
            <section className="order-confirmed-experience" id="order-confirmed-experience" aria-label="Order Confirmation">
              <div
                className="checkout-alert checkout-alert--success"
                id="payment-success-banner"
                role="status"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: '100%',
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '16px',
                  padding: 'clamp(1.5rem, 4vw, 2.5rem) clamp(0.85rem, 3vw, 1.5rem)',
                  marginBottom: '2rem',
                  textAlign: 'center',
                }}
              >
                <div
                  className="confirmed-icon-circle"
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2rem',
                    fontWeight: 800,
                    margin: '0 auto 1.25rem auto',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  ✓
                </div>

                <h1
                  className="confirmed-order-title"
                  id="confirmed-order-heading"
                  style={{
                    fontSize: 'clamp(1.35rem, 4vw, 1.75rem)',
                    fontWeight: 800,
                    color: '#14532d',
                    margin: '0 0 0.5rem 0',
                    maxWidth: '100%',
                    overflowWrap: 'break-word',
                  }}
                >
                  Your order is placed!
                </h1>
                <p
                  className="confirmed-order-subtitle"
                  style={{
                    fontSize: 'clamp(0.875rem, 2.5vw, 1rem)',
                    color: '#166534',
                    margin: '0 0 1.5rem 0',
                    maxWidth: '520px',
                    overflowWrap: 'break-word',
                  }}
                >
                  Order placed and confirmed successfully! You can now view your order in My Orders.
                </p>

                {/* Confirmed Snapshot Details */}
                <div
                  className="confirmed-details-card"
                  id="confirmed-details-card"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #dcfce7',
                    borderRadius: '12px',
                    padding: 'clamp(1rem, 3vw, 1.25rem)',
                    width: '100%',
                    maxWidth: '620px',
                    margin: '0 auto 1.5rem auto',
                    textAlign: 'left',
                    boxSizing: 'border-box',
                  }}
                >
                  <div
                    className="confirmed-details-grid"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
                      gap: '1rem',
                      width: '100%',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569', fontWeight: 700, letterSpacing: '0.05em' }}>
                        Order Number
                      </span>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1b4332' }}>
                        <code id="confirmed-order-number" style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }}>{verifiedOrderInfo.orderNumber}</code>
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569', fontWeight: 700, letterSpacing: '0.05em' }}>
                        Payment Status
                      </span>
                      <div style={{ marginTop: '0.15rem' }}>
                        <span
                          id="confirmed-payment-status"
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#dcfce7',
                            color: '#166534',
                            padding: '0.2rem 0.65rem',
                            borderRadius: '9999px',
                            fontSize: '0.85rem',
                            fontWeight: 700,
                          }}
                        >
                          {verifiedOrderInfo.paymentStatus}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569', fontWeight: 700, letterSpacing: '0.05em' }}>
                        Amount Paid
                      </span>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1b4332' }} id="confirmed-order-amount">
                        {formatPrice(verifiedOrderInfo.amount, verifiedOrderInfo.currency)}
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569', fontWeight: 700, letterSpacing: '0.05em' }}>
                        Payment Reference
                      </span>
                      <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                        <code id="confirmed-payment-reference" style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }}>{verifiedOrderInfo.attemptId}</code>
                      </div>
                    </div>
                  </div>

                  {verifiedOrderInfo.shippingAddressSnapshot && (
                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9', fontSize: '0.875rem', color: '#334155', overflowWrap: 'break-word' }}>
                      <span style={{ fontWeight: 600, color: '#166534' }}>Delivering to: </span>
                      <span>
                        {verifiedOrderInfo.shippingAddressSnapshot.name ? `${verifiedOrderInfo.shippingAddressSnapshot.name}, ` : ''}
                        {verifiedOrderInfo.shippingAddressSnapshot.line1}, {verifiedOrderInfo.shippingAddressSnapshot.city} {verifiedOrderInfo.shippingAddressSnapshot.postalCode}
                      </span>
                    </div>
                  )}
                </div>

                {/* What happens next */}
                <div
                  className="confirmed-next-steps"
                  id="confirmed-next-steps"
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: 'clamp(1rem, 3vw, 1.25rem)',
                    width: '100%',
                    maxWidth: '620px',
                    margin: '0 auto 1.5rem auto',
                    textAlign: 'left',
                    boxSizing: 'border-box',
                  }}
                >
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#1e293b', margin: '0 0 0.5rem 0' }}>
                    What happens next?
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.875rem', color: '#475569', lineHeight: 1.6 }}>
                    <li>Your order record has been confirmed with our authoritative order system.</li>
                    <li>Your order items will be prepared for packaging and fulfillment.</li>
                    <li>Delivery information is provided with your order.</li>
                  </ul>
                </div>

                {/* Action Buttons */}
                <div
                  className="confirmed-actions-row"
                  style={{
                    display: 'flex',
                    gap: '0.75rem',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    marginBottom: '1.5rem',
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  <Link
                    to={`/orders/${verifiedOrderInfo.orderNumber}`}
                    className="btn-primary"
                    id="btn-view-confirmed-order"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', padding: '0.65rem 1.5rem', fontWeight: 600 }}
                  >
                    View your order →
                  </Link>
                  <Link
                    to="/orders"
                    className="btn-secondary"
                    id="btn-all-orders"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', padding: '0.65rem 1.25rem' }}
                  >
                    All orders →
                  </Link>
                  <Link
                    to="/"
                    className="btn-secondary"
                    id="btn-continue-shopping"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', padding: '0.65rem 1.25rem' }}
                  >
                    Continue Shopping
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <>
              {/* Payment Success / Initiated Banner (Fallback) */}
              {paymentSuccessInfo && (
                <div
                  className="checkout-alert checkout-alert--success"
                  id="payment-success-banner"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                    width: '100%',
                    maxWidth: '100%',
                    boxSizing: 'border-box',
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '12px',
                    padding: 'clamp(1rem, 3vw, 1.25rem)',
                    marginBottom: '1.5rem',
                  }}
                  role="status"
                >
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#166534', margin: '0 0 0.5rem 0' }}>
                    ✓ {paymentSuccessInfo.message}
                  </h2>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', color: '#15803d', overflowWrap: 'anywhere' }}>
                    Payment Attempt ID: <code style={{ wordBreak: 'break-all' }}>{paymentSuccessInfo.attemptId}</code>
                    {paymentSuccessInfo.orderNumber && (
                      <span style={{ fontWeight: 600, marginLeft: '0.5rem' }}>
                        | Confirmed Order Number: <code style={{ wordBreak: 'break-all' }}>{paymentSuccessInfo.orderNumber}</code>
                      </span>
                    )}
                    {paymentSuccessInfo.providerOrderId && (
                      <span> | Gateway Reference: <code style={{ wordBreak: 'break-all' }}>{paymentSuccessInfo.providerOrderId}</code></span>
                    )}
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                    <Link to="/orders" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block', padding: '0.55rem 1.25rem' }}>
                      View My Orders →
                    </Link>
                    <Link to="/" className="btn-secondary" style={{ textDecoration: 'none', display: 'inline-block', padding: '0.55rem 1.25rem' }}>
                      Continue Shopping
                    </Link>
                  </div>
                </div>
              )}

              {/* Other Payment Status Banners (Pending, Cancelled, Unknown) */}
              {paymentResultState === 'PENDING_VERIFICATION' && (
                <div
                  className="checkout-alert checkout-alert--warning"
                  id="payment-pending-banner"
                  role="status"
                  aria-live="polite"
                  style={{
                    backgroundColor: '#fefce8',
                    border: '1px solid #fef08a',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px', borderColor: '#ca8a04', borderTopColor: 'transparent', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: '0 0 0.25rem 0', color: '#854d0e', fontSize: '1rem', fontWeight: 700 }}>
                        Payment Verification in Progress
                      </h3>
                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', color: '#713f12' }}>
                        {paymentStatusMessage || 'We are currently verifying your payment with the gateway. Your order is not yet confirmed. Please do not close or refresh this page.'}
                      </p>
                      {currentAttemptId && (
                        <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.8rem', color: '#854d0e' }}>
                          Payment Reference: <code>{currentAttemptId}</code>
                        </p>
                      )}
                      <button
                        type="button"
                        id="btn-recheck-status"
                        className="btn-secondary"
                        onClick={() => void handleCheckPaymentStatus()}
                        disabled={isCheckingAttempt}
                        style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem', marginTop: '0.25rem' }}
                      >
                        {isCheckingAttempt ? 'Checking status...' : 'Check Status Again'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {paymentResultState === 'CANCELLED' && (
                <div
                  className="checkout-alert checkout-alert--info"
                  id="payment-cancelled-banner"
                  role="status"
                  aria-live="polite"
                  style={{
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  <h3 style={{ margin: '0 0 0.25rem 0', color: '#1e40af', fontSize: '1rem', fontWeight: 700 }}>
                    Payment Window Closed or Cancelled
                  </h3>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', color: '#1e3a8a' }}>
                    {paymentStatusMessage || 'The payment process was closed or cancelled. Your order has not been placed, and no charges were incurred.'}
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      id="btn-resume-payment"
                      className="btn-primary"
                      onClick={() => {
                        setPaymentResultState('IDLE');
                        setPaymentStatusMessage(null);
                        void handleProceedToPayment(true);
                      }}
                      style={{ fontSize: '0.85rem', padding: '0.45rem 1rem' }}
                    >
                      Resume Payment →
                    </button>
                    <Link to="/cart" className="btn-secondary" style={{ fontSize: '0.85rem', padding: '0.45rem 1rem', textDecoration: 'none' }}>
                      Return to Cart
                    </Link>
                  </div>
                </div>
              )}

              {paymentResultState === 'UNKNOWN' && (
                <div
                  className="checkout-alert checkout-alert--warning"
                  id="payment-unknown-banner"
                  role="alert"
                  aria-live="assertive"
                  style={{
                    backgroundColor: '#fff7ed',
                    border: '1px solid #fed7aa',
                    borderRadius: '8px',
                    padding: '1.25rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  <h3 style={{ margin: '0 0 0.25rem 0', color: '#9a3412', fontSize: '1rem', fontWeight: 700 }}>
                    Payment Verification Delayed
                  </h3>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.875rem', color: '#7c2d12' }}>
                    {paymentStatusMessage || 'Your payment was received by the payment gateway, but verification is taking longer than expected. Please do not make another payment attempt.'}
                  </p>
                  {currentAttemptId && (
                    <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.8rem', color: '#9a3412' }}>
                      Payment Reference: <code>{currentAttemptId}</code>
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      id="btn-recheck-status"
                      className="btn-secondary"
                      onClick={() => void handleCheckPaymentStatus()}
                      disabled={isCheckingAttempt}
                      style={{ fontSize: '0.85rem', padding: '0.45rem 1rem' }}
                    >
                      {isCheckingAttempt ? 'Checking status...' : 'Check Payment Status'}
                    </button>
                    <Link to="/orders" className="btn-secondary" style={{ fontSize: '0.85rem', padding: '0.45rem 1rem', textDecoration: 'none' }}>
                      Check My Orders
                    </Link>
                  </div>
                </div>
              )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="checkout-alert checkout-alert--error" id="checkout-error-alert" role="alert" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                <span className="alert-icon">⚠️</span>
                <div className="alert-content">
                  <strong>Checkout Notice:</strong> {errorMessage}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {buyNowIntent.isBuyNow && (
                  <Link
                    to={buyNowIntent.item?.productId ? `/products/${buyNowIntent.item.productId}` : '/products'}
                    className="btn-secondary"
                    id="btn-return-buynow-error"
                    style={{
                      padding: '0.45rem 0.85rem',
                      borderRadius: '6px',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: '0.85rem',
                      background: '#ffffff',
                      border: '1px solid #d6d3d1',
                      color: '#292524',
                    }}
                  >
                    ← Return to {buyNowIntent.item?.productId ? 'Product' : 'Products'}
                  </Link>
                )}
                {session ? (
                  <button
                    className="btn-retry"
                    id="btn-retry-checkout"
                    onClick={() => {
                      setErrorMessage(null);
                      void handleProceedToPayment(true);
                    }}
                    style={{
                      padding: '0.45rem 1rem',
                      background: '#b91c1c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Retry Payment
                  </button>
                ) : (
                  <button
                    className="btn-retry"
                    id="btn-retry-checkout"
                    onClick={() => {
                      setErrorMessage(null);
                      void loadCheckoutSession(true);
                    }}
                    style={{
                      padding: '0.45rem 1rem',
                      background: '#1b4332',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Retry Checkout
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  style={{
                    padding: '0.45rem 0.85rem',
                    background: 'transparent',
                    border: '1px solid #f87171',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    color: '#991b1b',
                    fontSize: '0.85rem',
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Expired Session Notice */}
          {isExpired && !isLoading && (
            <div className="checkout-alert checkout-alert--warning" id="checkout-expired-alert" role="alert">
              <span className="alert-icon">⏰</span>
              <div className="alert-content">
                <strong>Session Expired:</strong> This checkout session has expired to protect price authority.
                Please revalidate to update current catalog prices and inventory state.
              </div>
              <button
                className="btn-reinit"
                id="btn-reinit-checkout"
                onClick={() => void loadCheckoutSession(true)}
              >
                Refresh Checkout
              </button>
            </div>
          )}

          {/* Validation Issues Notice */}
          {hasIssues && !isLoading && (
            <div className="checkout-alert checkout-alert--warning" id="checkout-validation-alert" role="alert">
              <span className="alert-icon">⚠️</span>
              <div className="alert-content">
                <strong>Action Required:</strong> Some items in your checkout have changes in availability or catalog price.
                <ul className="issues-list" id="checkout-issues-list">
                  {session?.issues.map((issue: CheckoutValidationIssue, index: number) => (
                    <li key={index} className="issue-item">
                      {issue.code === CheckoutIssueCode.PRICE_CHANGED && (
                        <span>
                          <strong>Price Update:</strong> {issue.message}
                        </span>
                      )}
                      {issue.code === CheckoutIssueCode.PRODUCT_UNAVAILABLE && (
                        <span>
                          <strong>Unavailable:</strong> {issue.message}
                        </span>
                      )}
                      {issue.code === CheckoutIssueCode.VARIANT_UNAVAILABLE && (
                        <span>
                          <strong>Variant Unavailable:</strong> {issue.message}
                        </span>
                      )}
                      {issue.code === CheckoutIssueCode.CART_CHANGED && (
                        <span>
                          <strong>Cart Changed:</strong> {issue.message}
                        </span>
                      )}
                      {issue.code !== CheckoutIssueCode.PRICE_CHANGED &&
                        issue.code !== CheckoutIssueCode.PRODUCT_UNAVAILABLE &&
                        issue.code !== CheckoutIssueCode.VARIANT_UNAVAILABLE &&
                        issue.code !== CheckoutIssueCode.CART_CHANGED && (
                          <span>{issue.message}</span>
                        )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="issues-actions">
                <Link
                  to={buyNowIntent.isBuyNow ? (buyNowIntent.item?.productId ? `/products/${buyNowIntent.item.productId}` : '/products') : '/cart'}
                  className="btn-return-cart"
                  id="btn-return-cart"
                >
                  {buyNowIntent.isBuyNow ? 'Return to Product' : 'Return to Cart to Fix'}
                </Link>
                <button
                  className="btn-revalidate"
                  id="btn-revalidate-issues"
                  onClick={() => void loadCheckoutSession(true)}
                >
                  Accept & Update
                </button>
              </div>
            </div>
          )}

          {/* Checkout Body: Two Columns */}
          {session && !isLoading && (
            <div className="checkout-layout">
              {/* Left Column: Items Snapshot */}
              <section className="checkout-items-section" aria-label="Order items snapshot">
                <div className="section-header">
                  <h2 className="section-title">
                    Order Items ({session.totalItems})
                  </h2>
                </div>

                <div className="items-table-container">
                  <table className="items-table" id="checkout-items-table">
                    <thead>
                      <tr>
                        <th>Product & Variant</th>
                        <th className="item-sku-col">SKU</th>
                        <th className="text-right item-unit-price-col">Unit Price</th>
                        <th className="text-center item-qty-col">Qty</th>
                        <th className="text-right">Line Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {session.items.map((item) => (
                        <tr key={item.id} className="item-row">
                          <td className="item-info-cell">
                            {item.primaryImageUrl && (
                              <img
                                src={item.primaryImageUrl}
                                alt={item.productName}
                                className="item-thumbnail"
                                onError={(e) => {
                                  (e.currentTarget as HTMLElement).style.display = 'none';
                                }}
                              />
                            )}
                            <div className="item-details">
                              <span className="item-name">{item.productName}</span>
                              <span className="item-mobile-meta">
                                {item.variantName ? `${item.variantName} • ` : ''}Qty: {item.quantity} × {formatPrice(item.unitPrice, item.currency)}
                              </span>
                            </div>
                          </td>
                          <td className="item-sku">{item.productSku}</td>
                          <td className="item-price text-right">
                            {formatPrice(item.unitPrice, item.currency)}
                          </td>
                          <td className="item-qty text-center">{item.quantity}</td>
                          <td className="item-total text-right">
                            {formatPrice(item.lineTotal, item.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Delivery Address Section */}
                <div
                  className="checkout-address-card"
                  id="checkout-address-card"
                  style={{
                    marginTop: '2rem',
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '1.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div>
                      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-neutral-900)', margin: 0 }}>
                        📍 Step 1: Delivery Address
                      </h2>
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-subtle)', margin: '0.25rem 0 0 0' }}>
                        Please provide the destination address for your order.
                      </p>
                    </div>
                    {session.shippingAddress?.line1 && (
                      <span
                        style={{
                          fontSize: '0.8rem',
                          backgroundColor: '#ecfdf5',
                          color: '#065f46',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '9999px',
                          fontWeight: 600,
                          border: '1px solid #a7f3d0',
                        }}
                      >
                        ✓ Address Saved
                      </span>
                    )}
                  </div>

                  {addressSuccessMsg && (
                    <div
                      style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: '#f0fdf4',
                        color: '#15803d',
                        borderRadius: '8px',
                        marginBottom: '1rem',
                        fontSize: '0.9rem',
                        border: '1px solid #bbf7d0',
                        fontWeight: 500,
                      }}
                      role="status"
                    >
                      {addressSuccessMsg}
                    </div>
                  )}

                  {session.shippingAddress?.line1 && !isEditingAddress ? (
                    <div
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #059669',
                        borderRadius: '10px',
                        padding: '1.25rem',
                        boxShadow: '0 2px 8px rgba(5, 150, 105, 0.08)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                            <strong style={{ fontSize: '1.1rem', color: '#111827' }}>
                              {session.shippingAddress.name}
                            </strong>
                            <span
                              style={{
                                fontSize: '0.825rem',
                                color: '#065f46',
                                backgroundColor: '#ecfdf5',
                                padding: '0.15rem 0.55rem',
                                borderRadius: '4px',
                                fontWeight: 500,
                              }}
                            >
                              📞 {session.shippingAddress.phone}
                            </span>
                          </div>
                          <p style={{ margin: '0.35rem 0', color: '#374151', fontSize: '0.95rem', lineHeight: '1.5' }}>
                            {session.shippingAddress.line1}
                            {session.shippingAddress.line2 ? `, ${session.shippingAddress.line2}` : ''}
                          </p>
                          <p style={{ margin: '0.25rem 0', color: '#6b7280', fontSize: '0.9rem' }}>
                            {session.shippingAddress.city}, {session.shippingAddress.state} — <strong>{session.shippingAddress.postalCode}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid="btn-change-address"
                          className="btn-secondary"
                          onClick={() => setIsEditingAddress(true)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            fontSize: '0.85rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                          }}
                        >
                          ✏️ Change Address
                        </button>
                      </div>
                    </div>
                  ) : user && !isManualEntry && (savedAddresses.length > 0 || isLoadingSavedAddresses) ? (
                    <div data-testid="checkout-saved-addresses-container">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#374151' }}>
                          Choose from your saved addresses:
                        </span>
                        <button
                          type="button"
                          data-testid="btn-checkout-add-address"
                          onClick={() => setIsAddressModalOpen(true)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            borderRadius: '6px',
                            backgroundColor: '#059669',
                            color: '#ffffff',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          + Add New Address
                        </button>
                      </div>

                      {isLoadingSavedAddresses ? (
                        <div
                          data-testid="checkout-addresses-loading"
                          style={{ padding: '1rem', color: '#4b5563', fontSize: '0.875rem' }}
                        >
                          Loading your saved delivery addresses...
                        </div>
                      ) : (
                        <div
                          data-testid="checkout-saved-addresses-grid"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                            gap: '0.875rem',
                            marginBottom: '1rem',
                          }}
                        >
                          {savedAddresses.map((addr) => (
                            <AddressCard
                              key={addr.id}
                              address={addr}
                              selectable
                              isSelected={selectedAddressId === addr.id}
                              onSelect={(selectedAddr) => {
                                void handleSelectSavedAddress(selectedAddr);
                              }}
                              isActionLoading={isSavingAddress}
                            />
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #f3f4f6' }}>
                        <button
                          type="button"
                          data-testid="btn-manual-address-toggle"
                          onClick={() => setIsManualEntry(true)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#4b5563',
                            fontSize: '0.85rem',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          Or enter a different delivery address manually
                        </button>
                        {session.shippingAddress?.line1 && (
                          <button
                            type="button"
                            onClick={() => setIsEditingAddress(false)}
                            style={{
                              padding: '0.4rem 0.85rem',
                              borderRadius: '6px',
                              border: '1px solid var(--color-border)',
                              background: '#ffffff',
                              fontSize: '0.85rem',
                              cursor: 'pointer',
                            }}
                          >
                            Keep Current Address
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {user && savedAddresses.length > 0 && (
                        <div style={{ marginBottom: '1rem' }}>
                          <button
                            type="button"
                            data-testid="btn-back-to-saved-addresses"
                            onClick={() => setIsManualEntry(false)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#059669',
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            ← Choose from your saved addresses
                          </button>
                        </div>
                      )}
                      <form
                        onSubmit={(e) => {
                          void handleSaveAddress(e);
                        }}
                      >

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                        <div>
                          <label htmlFor="address-name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                            Recipient Full Name *
                          </label>
                          <input
                            id="address-name"
                            type="text"
                            className="text-input"
                            value={shippingName}
                            onChange={(e) => setShippingName(e.target.value)}
                            placeholder="e.g. Anand Sharma"
                            aria-invalid={!!addressErrors.name}
                            aria-describedby={addressErrors.name ? 'address-name-error' : undefined}
                            style={{
                              width: '100%',
                              minHeight: '44px',
                              padding: '0.65rem',
                              borderRadius: '8px',
                              border: addressErrors.name ? '1px solid #dc2626' : '1px solid var(--color-border)',
                              fontSize: '0.95rem',
                            }}
                          />
                          {addressErrors.name && (
                            <span id="address-name-error" role="alert" style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.2rem', display: 'block' }}>
                              {addressErrors.name}
                            </span>
                          )}
                        </div>

                        <div>
                          <label htmlFor="address-phone" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                            Mobile Number * (10 digits)
                          </label>
                          <input
                            id="address-phone"
                            type="tel"
                            className="text-input"
                            value={shippingPhone}
                            onChange={(e) => setShippingPhone(e.target.value)}
                            placeholder="9876543210"
                            maxLength={10}
                            aria-invalid={!!addressErrors.phone}
                            aria-describedby={addressErrors.phone ? 'address-phone-error' : undefined}
                            style={{
                              width: '100%',
                              minHeight: '44px',
                              padding: '0.65rem',
                              borderRadius: '8px',
                              border: addressErrors.phone ? '1px solid #dc2626' : '1px solid var(--color-border)',
                              fontSize: '0.95rem',
                            }}
                          />
                          {addressErrors.phone && (
                            <span id="address-phone-error" role="alert" style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.2rem', display: 'block' }}>
                              {addressErrors.phone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ marginBottom: '1rem' }}>
                        <label htmlFor="address-line1" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                          Street Address / House / Flat / Building *
                        </label>
                        <input
                          id="address-line1"
                          type="text"
                          className="text-input"
                          value={shippingLine1}
                          onChange={(e) => setShippingLine1(e.target.value)}
                          placeholder="Flat 402, Green Meadows Apartment, MG Road"
                          aria-invalid={!!addressErrors.line1}
                          aria-describedby={addressErrors.line1 ? 'address-line1-error' : undefined}
                          style={{
                            width: '100%',
                            minHeight: '44px',
                            padding: '0.65rem',
                            borderRadius: '8px',
                            border: addressErrors.line1 ? '1px solid #dc2626' : '1px solid var(--color-border)',
                            fontSize: '0.95rem',
                          }}
                        />
                        {addressErrors.line1 && (
                          <span id="address-line1-error" role="alert" style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.2rem', display: 'block' }}>
                            {addressErrors.line1}
                          </span>
                        )}
                      </div>

                      <div style={{ marginBottom: '1rem' }}>
                        <label htmlFor="address-line2" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                          Landmark / Area / Colony (Optional)
                        </label>
                        <input
                          id="address-line2"
                          type="text"
                          className="text-input"
                          value={shippingLine2}
                          onChange={(e) => setShippingLine2(e.target.value)}
                          placeholder="Near Botanical Garden, Opposite City Park"
                          style={{
                            width: '100%',
                            minHeight: '44px',
                            padding: '0.65rem',
                            borderRadius: '8px',
                            border: '1px solid var(--color-border)',
                            fontSize: '0.95rem',
                          }}
                        />
                      </div>

                      {/* Location: PIN Code first for auto-fill, followed by City & State */}
                      <div className="checkout-pincode-section" style={{ marginBottom: '1rem' }}>
                        <label htmlFor="address-pincode" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                          PIN Code * (6 digits)
                        </label>
                        <input
                          id="address-pincode"
                          type="text"
                          className="text-input"
                          value={shippingPostalCode}
                          onChange={(e) => setShippingPostalCode(e.target.value)}
                          placeholder="560001"
                          maxLength={6}
                          aria-invalid={!!addressErrors.postalCode}
                          aria-describedby={addressErrors.postalCode ? 'address-postal-code-error' : undefined}
                          style={{
                            width: '100%',
                            minHeight: '44px',
                            padding: '0.65rem',
                            borderRadius: '8px',
                            border: addressErrors.postalCode ? '1px solid #dc2626' : '1px solid var(--color-border)',
                            fontSize: '0.95rem',
                          }}
                        />
                        {addressErrors.postalCode && (
                          <span id="address-postal-code-error" role="alert" style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.2rem', display: 'block' }}>
                            {addressErrors.postalCode}
                          </span>
                        )}
                        {isDetectingCheckoutPincode && (
                          <span style={{ color: '#C48B28', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                            Detecting location &amp; areas...
                          </span>
                        )}
                        {detectedCheckoutPincodeInfo && !isDetectingCheckoutPincode && (
                          <span style={{ color: '#073327', fontSize: '0.75rem', fontWeight: 600, marginTop: '0.25rem', display: 'block' }}>
                            ✓ Auto-detected: {detectedCheckoutPincodeInfo}
                          </span>
                        )}
                        {detectedCheckoutAreas.length > 1 && (
                          <div style={{ marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.7rem', color: '#6b7280' }}>Localities:</span>
                            {detectedCheckoutAreas.slice(0, 4).map((area) => (
                              <button
                                key={area}
                                type="button"
                                onClick={() => setShippingLine2(area)}
                                title={`Click to set ${area} as Area / Colony`}
                                style={{
                                  fontSize: '0.7rem',
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: '4px',
                                  backgroundColor: shippingLine2 === area ? '#d1fae5' : '#f3f4f6',
                                  color: shippingLine2 === area ? '#065f46' : '#374151',
                                  border: shippingLine2 === area ? '1px solid #10b981' : '1px solid #d1d5db',
                                  cursor: 'pointer',
                                }}
                              >
                                {area}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="checkout-address-city-state-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div>
                          <label htmlFor="address-city" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                            City / District *
                          </label>
                          <input
                            id="address-city"
                            type="text"
                            className="text-input"
                            value={shippingCity}
                            onChange={(e) => setShippingCity(e.target.value)}
                            placeholder="Bengaluru"
                            aria-invalid={!!addressErrors.city}
                            aria-describedby={addressErrors.city ? 'address-city-error' : undefined}
                            style={{
                              width: '100%',
                              minHeight: '44px',
                              padding: '0.65rem',
                              borderRadius: '8px',
                              border: addressErrors.city ? '1px solid #dc2626' : '1px solid var(--color-border)',
                              fontSize: '0.95rem',
                            }}
                          />
                          {addressErrors.city && (
                            <span id="address-city-error" role="alert" style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.2rem', display: 'block' }}>
                              {addressErrors.city}
                            </span>
                          )}
                        </div>

                        <div>
                          <label htmlFor="address-state" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                            State *
                          </label>
                          <input
                            id="address-state"
                            type="text"
                            className="text-input"
                            value={shippingState}
                            onChange={(e) => setShippingState(e.target.value)}
                            placeholder="Karnataka"
                            aria-invalid={!!addressErrors.state}
                            aria-describedby={addressErrors.state ? 'address-state-error' : undefined}
                            style={{
                              width: '100%',
                              minHeight: '44px',
                              padding: '0.65rem',
                              borderRadius: '8px',
                              border: addressErrors.state ? '1px solid #dc2626' : '1px solid var(--color-border)',
                              fontSize: '0.95rem',
                            }}
                          />
                          {addressErrors.state && (
                            <span id="address-state-error" role="alert" style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.2rem', display: 'block' }}>
                              {addressErrors.state}
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                          type="submit"
                          id="btn-save-address"
                          disabled={isSavingAddress}
                          style={{
                            minHeight: '44px',
                            padding: '0.85rem 1.75rem',
                            borderRadius: '10px',
                            background: '#1b4332',
                            color: '#ffffff',
                            border: 'none',
                            fontWeight: 700,
                            fontSize: '1rem',
                            cursor: isSavingAddress ? 'not-allowed' : 'pointer',
                            boxShadow: '0 4px 12px rgba(27, 67, 50, 0.25)',
                          }}
                        >
                          {isSavingAddress ? 'Saving Address...' : '✓ Deliver to this Address'}
                        </button>
                        {isEditingAddress && session.shippingAddress?.line1 && (
                          <button
                            type="button"
                            onClick={() => setIsEditingAddress(false)}
                            style={{
                              minHeight: '44px',
                              padding: '0.85rem 1.25rem',
                              borderRadius: '10px',
                              background: '#ffffff',
                              border: '1px solid var(--color-border)',
                              fontSize: '0.95rem',
                              cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                  )}
                </div>
              </section>


              {/* Right Column: Order Summary & Review */}
              <aside className="checkout-summary-section" aria-label="Checkout summary">
                <div className="summary-card" style={{ position: 'relative', overflow: 'hidden' }}>
                  <ArtisanalFoliageCorner size={36} color="#C48B28" style={{ position: 'absolute', top: 0, right: 0, pointerEvents: 'none' }} />
                  <h2 className="summary-title" style={{ fontFamily: 'var(--font-family-display)', color: '#073327', fontWeight: 800 }}>Checkout Summary</h2>

                  <div className="summary-row">
                    <span className="summary-label" style={{ color: '#4A5B52', fontWeight: 600 }}>Items Subtotal</span>
                    <span className="summary-value" id="checkout-subtotal" style={{ color: '#073327', fontWeight: 700 }}>
                      {formatPrice(session.subtotal, session.currency)}
                    </span>
                  </div>

                  <div className="summary-row" style={{ alignItems: 'flex-start' }}>
                    <span className="summary-label" style={{ flexShrink: 0, color: '#4A5B52', fontWeight: 600 }}>Delivery</span>
                    <span
                      className="summary-value"
                      id="checkout-delivery-fee"
                      style={{ color: '#5C6E64', fontWeight: 500, fontSize: '0.85rem', textAlign: 'right' }}
                    >
                      Delivery information is provided with your order.
                    </span>
                  </div>

                  <div className="summary-row" style={{ borderTop: '1.5px solid #E8DFD1', paddingTop: '0.85rem', marginTop: '0.5rem' }}>
                    <strong className="summary-label" style={{ fontSize: '1.05rem', color: '#073327' }}>Payable Total</strong>
                    <strong className="summary-value" id="checkout-total" style={{ fontSize: '1.35rem', color: '#073327', fontWeight: 800, fontFamily: 'var(--font-family-display)' }}>
                      {formatPrice(session.subtotal, session.currency)}
                    </strong>
                  </div>

                  <div className="summary-notice" style={{ marginTop: '1.25rem', background: '#FAF8F4', border: '1.5px dashed #E8DFD1', borderRadius: '14px' }}>
                    <p className="notice-item" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ArtisanalShieldIcon size={18} style={{ flexShrink: 0 }} />
                      <span style={{ color: '#4A5B52', fontSize: '0.825rem' }}>256-bit encrypted secure Razorpay payment gateway</span>
                    </p>
                    <p className="notice-item" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ color: '#C48B28', fontWeight: 700 }}>✦</span>
                      <span style={{ color: '#4A5B52', fontSize: '0.825rem' }}>Authoritative pricing verified directly with server catalog</span>
                    </p>
                  </div>

                  {isProcessingPayment && (
                    <div
                      className="checkout-alert checkout-alert--info"
                      id="checkout-payment-processing-alert"
                      role="status"
                      aria-live="polite"
                      style={{
                        backgroundColor: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        borderRadius: '8px',
                        padding: '0.75rem 1rem',
                        marginTop: '1rem',
                        color: '#1e40af',
                        fontSize: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <div className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} aria-hidden="true" />
                      <span>Connecting with secure payment gateway. Please keep this window open...</span>
                    </div>
                  )}

                  <div className="summary-actions" style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {!session.shippingAddress?.line1 ? (
                      <button
                        id="btn-proceed-payment"
                        className="btn-primary"
                        onClick={async () => {
                          if (shippingName.trim() && shippingPhone.trim() && shippingLine1.trim() && shippingCity.trim() && shippingPostalCode.trim()) {
                            await handleProceedToPayment(true);
                          } else {
                            const el = document.getElementById('checkout-address-card');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                            setErrorMessage('Please confirm your delivery address below before proceeding to payment.');
                          }
                        }}
                        style={{
                          minHeight: '48px',
                          padding: '0.85rem 1rem',
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, #073327 0%, #0F4D3A 100%)',
                          color: '#ffffff',
                          border: 'none',
                          fontWeight: 700,
                          fontSize: '1rem',
                          cursor: 'pointer',
                          width: '100%',
                          textAlign: 'center',
                          boxShadow: '0 4px 12px rgba(7, 51, 39, 0.25)',
                        }}
                      >
                        📍 Enter Delivery Address to Continue
                      </button>
                    ) : (
                      <button
                        id="btn-proceed-payment"
                        className="btn-primary"
                        onClick={() => void handleProceedToPayment(paymentResultState === 'CANCELLED' || paymentResultState === 'FAILED')}
                        disabled={
                          !session.isValid ||
                          isExpired ||
                          isProcessingPayment ||
                          paymentResultState === 'PROCESSING' ||
                          paymentResultState === 'PENDING_VERIFICATION' ||
                          paymentResultState === 'CONFIRMED' ||
                          paymentResultState === 'UNKNOWN'
                        }
                        style={{
                          minHeight: '48px',
                          padding: '1rem',
                          borderRadius: '10px',
                          background: (!session.isValid || isExpired || isProcessingPayment || paymentResultState === 'PROCESSING' || paymentResultState === 'PENDING_VERIFICATION' || paymentResultState === 'UNKNOWN') ? '#9ca3af' : '#1b4332',
                          color: '#ffffff',
                          border: 'none',
                          fontWeight: 700,
                          fontSize: '1.05rem',
                          cursor: (!session.isValid || isExpired || isProcessingPayment || paymentResultState === 'PROCESSING' || paymentResultState === 'PENDING_VERIFICATION' || paymentResultState === 'CONFIRMED' || paymentResultState === 'UNKNOWN') ? 'not-allowed' : 'pointer',
                          width: '100%',
                          textAlign: 'center',
                          boxShadow: '0 4px 16px rgba(27, 67, 50, 0.35)',
                        }}
                        title={
                          !session.isValid
                            ? 'Resolve validation issues before payment'
                            : isExpired
                            ? 'Session expired. Please revalidate'
                            : isProcessingPayment || paymentResultState === 'PROCESSING'
                            ? 'Payment is currently being processed'
                            : paymentResultState === 'PENDING_VERIFICATION'
                            ? 'Payment verification in progress'
                            : paymentResultState === 'UNKNOWN'
                            ? 'Payment verification delayed. Check status'
                            : 'Proceed to authorize payment'
                        }
                        aria-label="Proceed to Payment"
                      >
                        {isProcessingPayment || paymentResultState === 'PROCESSING'
                          ? 'Connecting to Gateway...'
                          : paymentResultState === 'PENDING_VERIFICATION'
                          ? 'Verifying Payment...'
                          : paymentResultState === 'UNKNOWN'
                          ? 'Verification in Progress'
                          : paymentResultState === 'CANCELLED' || paymentResultState === 'FAILED'
                          ? `Retry Authoritative Payment (${formatPrice(session.subtotal, session.currency)})`
                          : '💳 Pay with Razorpay →'}
                      </button>
                    )}

                    {paymentResultState === 'UNKNOWN' && (
                      <p
                        className="payment-warning-text"
                        id="unknown-payment-warning"
                        style={{ color: '#b91c1c', fontSize: '0.825rem', margin: '0.25rem 0 0 0', textAlign: 'center' }}
                      >
                        Verification in progress. Do not pay again while your previous payment is being verified.
                      </p>
                    )}

                    <button
                      id="btn-revalidate-checkout"
                      className="btn-secondary"
                      onClick={() => void handleRevalidate()}
                      disabled={isRevalidating}
                      style={{
                        minHeight: '44px',
                        padding: '0.65rem',
                        fontSize: '0.85rem',
                        background: 'transparent',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        cursor: isRevalidating ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isRevalidating ? 'Verifying...' : '🔄 Refresh Prices & Cart'}
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          )}
            </>
          )}
        </div>
      </main>

      {/* ── Scoped Styles ── */}
      <style>{`
        .checkout-page {
          min-height: 100vh;
          background: var(--color-bg, #fbfbf9);
          color: var(--color-text, #1c1917);
          font-family: var(--font-family-sans, system-ui, -apple-system, sans-serif);
          display: flex;
          flex-direction: column;
          padding-bottom: max(1.5rem, env(safe-area-inset-bottom, 0px));
          width: 100%;
          max-width: 100vw;
          overflow-x: hidden;
          box-sizing: border-box;
        }

        :focus-visible {
          outline: 2px solid var(--color-primary-600, #1b4332);
          outline-offset: 2px;
        }

        /* Phase 20E.4: Confirmed Order & Result States Styling */
        .order-confirmed-experience {
          max-width: 800px;
          margin: 0 auto;
          width: 100%;
          box-sizing: border-box;
        }

        .checkout-alert--success {
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
        }

        .confirmed-icon-circle {
          box-shadow: 0 4px 12px rgba(22, 101, 52, 0.15);
        }

        .confirmed-details-card {
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
          width: 100%;
          box-sizing: border-box;
          overflow-wrap: anywhere;
        }

        .confirmed-next-steps {
          width: 100%;
          box-sizing: border-box;
        }

        .confirmed-details-card code,
        .checkout-alert code {
          word-break: break-all;
          overflow-wrap: anywhere;
        }

        #btn-view-confirmed-order:focus-visible,
        #btn-all-orders:focus-visible,
        #btn-continue-shopping:focus-visible,
        #btn-recheck-status:focus-visible,
        #btn-resume-payment:focus-visible {
          outline: 2px solid #166534;
          outline-offset: 2px;
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }

        .checkout-header {
          background: rgba(253, 251, 247, 0.94);
          backdrop-filter: blur(16px);
          border-bottom: 1.5px solid #E8DFD1;
          box-shadow: 0 2px 14px rgba(180, 150, 100, 0.08);
          padding: 1rem 1.5rem;
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .header-container {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .brand-logo {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          text-decoration: none;
          color: inherit;
        }

        .brand-leaf {
          font-size: 1.5rem;
        }

        .brand-text {
          font-size: 1.25rem;
          font-weight: 800;
          letter-spacing: 0.05em;
          color: #073327;
        }

        .brand-badge {
          font-size: 0.75rem;
          font-weight: 600;
          color: #C48B28;
          letter-spacing: 0.1em;
        }

        .steps-list {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin: 0;
          padding: 0;
          font-size: 0.875rem;
        }

        .step-item {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-weight: 500;
        }

        .step-item--completed {
          color: #073327;
          font-weight: 600;
        }

        .step-item--completed .step-number {
          background: linear-gradient(135deg, #C48B28 0%, #9B6717 100%);
          color: #ffffff;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .step-item--active {
          color: #073327;
          font-weight: 700;
        }

        .step-item--active .step-number {
          background: #073327;
          color: #ffffff;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .step-item--disabled {
          opacity: 0.5;
        }

        .step-item--disabled .step-number {
          background: #E8DFD1;
          color: #78716c;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
        }

        .step-link {
          text-decoration: none;
          color: inherit;
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .step-divider {
          color: #C48B28;
        }

        .checkout-main {
          flex: 1;
          padding: 2.5rem 1.5rem;
        }

        .checkout-container {
          max-width: 1200px;
          margin: 0 auto;
        }

        .page-heading {
          margin-bottom: 2rem;
        }

        .page-title {
          font-family: var(--font-family-display);
          font-size: clamp(1.75rem, 3vw, 2.25rem);
          font-weight: 800;
          color: #073327;
          margin: 0 0 0.5rem 0;
        }

        .page-subtitle {
          font-size: 0.95rem;
          color: #4A5B52;
          margin: 0;
        }

        .checkout-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 4rem 2rem;
          gap: 1rem;
          color: #57534e;
        }

        .spinner {
          width: 36px;
          height: 36px;
          border: 3px solid #E8DFD1;
          border-top-color: #073327;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .checkout-alert {
          display: flex;
          gap: 1rem;
          align-items: flex-start;
          padding: 1.25rem;
          border-radius: 14px;
          margin-bottom: 2rem;
          font-size: 0.95rem;
        }

        .checkout-alert--error {
          background: #fee2e2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }

        .checkout-alert--warning {
          background: #fef3c7;
          color: #92400e;
          border: 1px solid #fde68a;
        }

        .alert-icon {
          font-size: 1.25rem;
        }

        .alert-content {
          flex: 1;
        }

        .issues-list {
          margin: 0.5rem 0 0 0;
          padding-left: 1.25rem;
        }

        .issue-item {
          margin-bottom: 0.25rem;
        }

        .issues-actions {
          display: flex;
          gap: 0.75rem;
          margin-top: 1rem;
        }

        .btn-return-cart {
          background: #073327;
          color: #ffffff;
          padding: 0.5rem 1rem;
          border-radius: 9999px;
          text-decoration: none;
          font-weight: 700;
          font-size: 0.875rem;
          border: 1px solid rgba(196, 139, 40, 0.35);
        }

        .btn-revalidate,
        .btn-retry,
        .btn-reinit {
          background: #ffffff;
          border: 1.5px solid #E8DFD1;
          color: #073327;
          padding: 0.5rem 1rem;
          border-radius: 9999px;
          font-weight: 700;
          font-size: 0.875rem;
          cursor: pointer;
        }

        .checkout-layout {
          display: grid;
          grid-template-columns: 1fr 380px;
          gap: 2.5rem;
          align-items: start;
        }

        @media (max-width: 960px) {
          .checkout-layout {
            grid-template-columns: 1fr;
          }
        }

        .checkout-items-section {
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF8F4 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 16px;
          padding: 1.75rem;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        }

        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.25rem;
          padding-bottom: 1rem;
          border-bottom: 1.5px solid #E8DFD1;
        }

        .section-title {
          font-family: var(--font-family-display);
          font-size: 1.25rem;
          font-weight: 800;
          color: #073327;
          margin: 0;
        }

        .snapshot-tag {
          font-size: 0.75rem;
          font-weight: 600;
          background: #f0fdf4;
          color: #166534;
          border: 1px solid #bbf7d0;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
        }

        .items-table-container {
          overflow-x: auto;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.95rem;
        }

        .items-table th {
          text-align: left;
          padding: 0.75rem 0.5rem;
          color: #073327;
          font-weight: 700;
          font-size: 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 1.5px solid #E8DFD1;
        }

        .items-table td {
          padding: 1rem 0.5rem;
          border-bottom: 1px solid #EFE9DE;
          vertical-align: middle;
        }

        .text-right {
          text-align: right;
        }

        .text-center {
          text-align: center;
        }

        .item-info-cell {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .item-thumbnail {
          width: 54px;
          height: 54px;
          border-radius: 10px;
          object-fit: cover;
          background: #F5F0E6;
          border: 1px solid #E8DFD1;
        }

        .item-name {
          font-weight: 600;
          color: #073327;
        }

        .item-mobile-meta {
          display: none;
        }

        .item-sku {
          font-family: monospace;
          color: #78716c;
          font-size: 0.85rem;
        }

        .item-price {
          font-weight: 500;
          color: #3B3835;
        }

        .item-total {
          font-weight: 700;
          color: #073327;
        }

        .summary-card {
          position: relative;
          background: linear-gradient(180deg, #FFFFFF 0%, #FAF7F0 100%);
          border: 1.5px solid #E8DFD1;
          border-radius: 18px;
          padding: 1.75rem;
          box-shadow: 0 8px 24px rgba(7, 51, 39, 0.05);
        }

        .summary-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: #073327;
          margin: 0 0 1.5rem 0;
          padding-bottom: 0.75rem;
          border-bottom: 1px solid #EFE9DE;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 1.2rem;
          font-weight: 700;
          color: #073327;
          margin-bottom: 1.5rem;
        }

        .summary-notice {
          background: #FAF7F0;
          border: 1px solid #E8DFD1;
          border-radius: 12px;
          padding: 1rem;
          margin-bottom: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          font-size: 0.85rem;
          color: #4A453E;
        }

        .notice-item {
          display: flex;
          gap: 0.5rem;
          align-items: flex-start;
          margin: 0;
        }

        .notice-icon {
          color: #073327;
          font-weight: 700;
        }

        .summary-actions {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .btn-primary {
          width: 100%;
          background: linear-gradient(135deg, #073327 0%, #0F4D3A 100%);
          color: #FFFDF9;
          border: 1.5px solid rgba(196, 139, 40, 0.4);
          padding: 0.9rem 1.5rem;
          border-radius: 9999px;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(7, 51, 39, 0.25);
          transition: all 0.2s ease;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }

        .btn-primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #0F4D3A 0%, #16654E 100%);
          box-shadow: 0 6px 18px rgba(7, 51, 39, 0.3);
          transform: translateY(-1px);
        }

        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          box-shadow: none;
        }

        .btn-secondary {
          width: 100%;
          background: #FFFFFF;
          color: #073327;
          border: 1.5px solid #E8DFD1;
          padding: 0.75rem 1.5rem;
          border-radius: 9999px;
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }

        .btn-secondary:hover:not(:disabled) {
          background: #F5F0E6;
          border-color: #C48B28;
        }

        @media (max-width: 640px) {
          .page-title {
            font-size: 1.35rem !important;
            margin-bottom: 0.25rem !important;
          }

          .page-subtitle {
            font-size: 0.825rem !important;
            margin-top: 0.2rem !important;
            line-height: 1.35 !important;
          }

          .checkout-layout {
            gap: 1.25rem !important;
          }

          .checkout-items-section {
            padding: 0.85rem !important;
            border-radius: 14px !important;
          }

          .section-header {
            margin-bottom: 0.75rem !important;
            padding-bottom: 0.5rem !important;
          }

          .section-title {
            font-size: 1.05rem !important;
          }

          .items-table thead {
            display: none !important;
          }

          .items-table,
          .items-table tbody {
            display: block;
            width: 100%;
          }

          .items-table tr.item-row {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 0.75rem !important;
            margin-bottom: 0.65rem !important;
            padding: 0.65rem 0.75rem !important;
            border: 1.5px solid #E8DFD1 !important;
            border-radius: 12px !important;
            background: #FFFFFF !important;
            box-shadow: 0 2px 6px rgba(7, 51, 39, 0.04) !important;
          }

          .items-table td.item-info-cell {
            display: flex !important;
            align-items: center !important;
            gap: 0.65rem !important;
            flex: 1 !important;
            padding: 0 !important;
            border: none !important;
            margin: 0 !important;
            min-width: 0 !important;
          }

          .items-table td.item-info-cell .item-thumbnail {
            width: 44px !important;
            height: 44px !important;
            border-radius: 8px !important;
            flex-shrink: 0 !important;
          }

          .items-table td.item-info-cell .item-details {
            display: flex !important;
            flex-direction: column !important;
            gap: 0.15rem !important;
            min-width: 0 !important;
          }

          .items-table td.item-info-cell .item-name {
            font-size: 0.88rem !important;
            font-weight: 700 !important;
            color: #073327 !important;
            line-height: 1.25 !important;
          }

          .item-mobile-meta {
            display: block !important;
            font-size: 0.78rem !important;
            color: #6A665E !important;
            font-weight: 500 !important;
          }

          .item-sku-col,
          .items-table td.item-sku {
            display: none !important;
          }

          .item-unit-price-col,
          .items-table td.item-price {
            display: none !important;
          }

          .item-qty-col,
          .items-table td.item-qty {
            display: none !important;
          }

          .items-table td.item-total {
            display: block !important;
            width: auto !important;
            text-align: right !important;
            font-size: 0.95rem !important;
            font-weight: 800 !important;
            color: #073327 !important;
            padding: 0 !important;
            border: none !important;
            margin: 0 !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
          }

          .items-table td.item-total::before {
            display: none !important;
            content: none !important;
          }

          .checkout-address-card {
            padding: 0.85rem !important;
            margin-top: 1rem !important;
            border-radius: 14px !important;
          }

          .summary-card {
            padding: 1rem 0.85rem !important;
            border-radius: 14px !important;
          }

          .summary-title {
            font-size: 1.1rem !important;
            margin-bottom: 1rem !important;
          }

          .checkout-main {
            padding: 0.75rem 0.5rem !important;
          }

          .header-container {
            padding: 0.5rem 0.75rem !important;
          }

          .steps-list {
            gap: 0.35rem !important;
            font-size: 0.75rem !important;
          }

          .confirmed-actions-row {
            flex-direction: column !important;
            width: 100% !important;
          }

          .checkout-address-city-state-grid {
            grid-template-columns: 1fr !important;
            gap: 0.85rem !important;
          }

          .checkout-pincode-section {
            width: 100% !important;
          }

          #btn-view-confirmed-order,
          #btn-all-orders,
          #btn-continue-shopping {
            width: 100% !important;
            justify-content: center !important;
            text-align: center !important;
            box-sizing: border-box !important;
          }
        }

        /* ── Dark Mode Overrides for Checkout Page ── */
        [data-theme='dark'] .checkout-page {
          background-color: var(--color-bg, #07150E) !important;
        }

        [data-theme='dark'] .checkout-items-section {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35) !important;
        }

        [data-theme='dark'] .section-header {
          border-bottom-color: #1B3C2D !important;
        }

        [data-theme='dark'] .section-title {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .items-table th {
          background-color: #132D21 !important;
          color: #F3C55C !important;
          border-bottom-color: #1B3C2D !important;
        }

        [data-theme='dark'] .items-table td {
          border-bottom-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .items-table tr.item-row {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .item-thumbnail {
          background: #07150E !important;
          border-color: #1B3C2D !important;
        }

        [data-theme='dark'] .item-name {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .item-total {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .summary-card {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4) !important;
        }

        [data-theme='dark'] .summary-title {
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .btn-secondary,
        [data-theme='dark'] .btn-revalidate,
        [data-theme='dark'] .btn-retry,
        [data-theme='dark'] .btn-reinit {
          background: #0D2218 !important;
          border-color: #1B3C2D !important;
          color: #FAF6ED !important;
        }

        [data-theme='dark'] .btn-secondary:hover {
          background: #143525 !important;
          border-color: #C48B28 !important;
        }
      `}</style>

      <AddressFormModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
        onSuccess={(savedAddr) => {
          void handleModalAddressSaved(savedAddr);
        }}
      />

      <Footer />
    </div>
  );
}

