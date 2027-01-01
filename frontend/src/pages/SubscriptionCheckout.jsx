import React from "react";
import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { apiRequest, useAuth } from "../auth.jsx";
import { Check, CircleAlert } from "lucide-react";



export const SubscriptionCheckout = () => {
  function PageStatus({ message, error = false }) {
  if (!message) return null;
  return (
    <div
      className={`my-[11px] flex items-start gap-2 rounded-[5px] border p-[14px] text-[13px] leading-[1.6] ${
        error
          ? "border-[#eddbd5] bg-[#fbf2ef] text-[#a05447]"
          : "border-[#d5e5d4] bg-[#f1f7f0] text-[#4f704e]"
      } [&_svg]:shrink-0`}
      role="status"
    >
      {error ? <CircleAlert size={16} /> : <Check size={16} />}
      {message}
    </div>
  );
}


  const { state } = useLocation();
  const navigate = useNavigate();
  const { token, user, signIn, signOut } = useAuth();
  const returnTo = state?.returnTo || "/dashboard";

  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);


  
  useEffect(() => {
    let active = true;
    apiRequest("subscriptions/plans")
      .then((data) => {
        if (active) setPlans(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load plans.");
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!user || !token || !["USER", "REPRESENTATIVE"].includes(user.role)) {
    return <Navigate to="/login" replace />;
  }

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;

  async function handlePayment() {
    if (!selectedPlan) return;
    setPaying(true);
    setError("");

    try {
      const order = await apiRequest("subscriptions/create-order", {
        method: "POST",
        token,
        body: JSON.stringify({ planId: selectedPlan.id }),
      });

      if (!window.Razorpay) {
        throw new Error("Razorpay checkout script failed to load.");
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Representative Subscription",
        description: `${selectedPlan.name} (${selectedPlan.durationMonths} months)`,
        order_id: order.orderId,
        prefill: {
          name: user.email || "",
          email: user.email || "",
        },
        handler: async (response) => {
          try {
            const verified = await apiRequest("subscriptions/verify-payment", {
            method: "POST",
            token,
            body: JSON.stringify({
              planId: selectedPlan.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
            });

            signIn(verified.accessToken, {
            email: user.email,
            role: verified.role,
            status: verified.status,
            });

            setConfirmation({
              planName: selectedPlan.name,
              amountInRupees: selectedPlan.amountInRupees,
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              message: verified.message || "Payment verified. Representative access is active.",
            });
          } catch (verifyErr) {
            setError(verifyErr.message || "Payment verification failed.");
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        setError(resp?.error?.description || "Payment failed. Please try again.");
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      if (err.status === 401) {
        signOut();
        navigate("/login", {
          replace: true,
          state: {
            returnTo: "/subscription-checkout",
            checkoutReturnTo: returnTo,
            sessionExpired: true,
          },
        });
        return;
      }
      setError(err.message || "Unable to start payment.");
      setPaying(false);
    }
  }

  if (confirmation) {
    return (
      <main className="grid min-h-[62vh] place-items-start justify-items-center bg-[#f3f4ee] px-[18px] pt-[54px] pb-[75px] max-[680px]:px-[13px] max-[680px]:pt-[34px] max-[680px]:pb-[50px]">
        <div className="w-full max-w-[520px] rounded-[9px] border border-[#e4e8e0] bg-white p-9 shadow-[0_12px_35px_#233a2510] max-[680px]:px-5 max-[680px]:py-[26px]">
          <CheckCircle2 size={28} className="text-[#264d3a]" />
          <p className="mb-[9px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">PAYMENT CONFIRMED</p>
          <h1 className="m-0 font-[Manrope] text-[34px] font-bold tracking-[-.6px] text-[#27382c] max-[680px]:text-[29px]">Representative access active.</h1>
          <p className="my-2 mb-5 text-base leading-[1.7] text-[#788178] max-[680px]:text-sm">{confirmation.message}</p>
          <dl className="mb-5 grid grid-cols-2 gap-3 text-sm max-[520px]:grid-cols-1">
            <div>
              <dt className="text-xs font-semibold text-[#788178]">Plan</dt>
              <dd className="m-0 break-all text-[#344439]">{confirmation.planName}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#788178]">Amount</dt>
              <dd className="m-0 break-all text-[#344439]">₹{confirmation.amountInRupees}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#788178]">Order ID</dt>
              <dd className="m-0 break-all text-[#344439]">{confirmation.orderId}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-[#788178]">Payment ID</dt>
              <dd className="m-0 break-all text-[#344439]">{confirmation.paymentId}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[13px] text-xs font-bold text-white hover:bg-[#183b2c]"
            onClick={() => navigate(returnTo, { replace: true })}
          >
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1120px] px-5 pt-[52px] pb-20 max-[680px]:px-[13px] max-[680px]:pt-8 max-[680px]:pb-14">
      <div className="mb-5 flex items-start justify-between gap-[18px] max-[680px]:flex-col">
        <div>
          <p className="mb-[7px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">SUBSCRIPTION & CHECKOUT</p>
          <h1 className="m-0 break-words font-[Manrope] text-[34px] font-bold tracking-[-.6px] text-[#27382c] max-[680px]:text-[29px]">Choose a plan to create your profile</h1>
          <p className="mt-[6px] text-base leading-[1.65] text-[#7a837b] max-[680px]:text-sm">
            Payment unlocks political profile creation and representative tools. Free accounts can continue to browse public profiles without subscribing.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[14px] text-sm font-bold text-[#264d3a] hover:bg-[#eff1ea] max-[680px]:self-end"
          onClick={() => navigate(returnTo)}
        >
          <ArrowLeft size={15} /> Back to dashboard
        </button>
      </div>

      <PageStatus message={error} error />

      <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
        {loadingPlans ? (
          <p>Loading subscription plans…</p>
        ) : plans.length === 0 ? (
          <p>No subscription plans are available right now. Please try again later.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const active = plan.id === selectedPlanId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`rounded-xl border p-5 text-left transition ${
                    active
                      ? "border-[#264d3a] bg-[#f5f7f2] ring-2 ring-[#264d3a]"
                      : "border-[#e4e8e0] hover:border-[#9aab98]"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#788178]">
                    {plan.durationMonths} months
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-[#293a2e]">{plan.name}</h2>
                  <p className="mt-2 text-2xl font-bold text-[#264d3a]">₹{plan.amountInRupees}</p>
                  {plan.description && (
                    <p className="mt-2 text-sm text-[#687469]">{plan.description}</p>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-sm text-[#687469]">
            <ShieldCheck size={16} /> UPI apps, cards, and Razorpay verification
          </span>
          <button
            type="button"
            disabled={!selectedPlan || paying}
            onClick={handlePayment}
            className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[14px] text-sm font-bold text-white hover:bg-[#183b2c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {paying
              ? "Opening Razorpay…"
              : selectedPlan
                ? `Pay ₹${selectedPlan.amountInRupees} & unlock profile`
                : "Select a plan to pay"}
          </button>
        </div>
      </section>
    </main>
  );
}


