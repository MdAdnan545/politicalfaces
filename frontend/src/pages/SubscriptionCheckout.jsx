import React from 'react'
import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { apiRequest, resolveMediaUrl, useAuth } from '../auth.jsx';

import {
 
  Check,
  CircleAlert,
} from "lucide-react";



export const SubscriptionCheckout = () => {

  function PageStatus({ message, error = false }) {
  if (!message) return null;
  return (
    <div
      className={error ? "form-alert form-alert-error" : "form-alert"}
      role="status"
    >
      {error ? <CircleAlert size={16} /> : <Check size={16} />}
      {message}
    </div>
  );
}


  
// const API_BASE = "http://localhost:8080/api/subscriptions"; // adjust if using full origin + auth header via your apiRequest helper


  const { state } = useLocation();
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const profileSubmission = state?.profileSubmission;
  const returnTo = state?.returnTo || "/dashboard";

  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);


  
  useEffect(() => {
    let active = true;
    apiRequest("subscriptions/plans", { token })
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
  }, [token]);

  if (!user || !token || user.role !== "REPRESENTATIVE") {
    return <Navigate to="/login" replace />;
  }
  if (!profileSubmission) {
    return <Navigate to={returnTo} replace />;
  }

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || null;

  async function handlePayAndSubmit() {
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
          name: profileSubmission.name || "",
          email: user.email || "",
          contact: profileSubmission.publicContact || "",
        },
        handler: async (response) => {
          try {
            const verified = await apiRequest(
              "subscriptions/verify-and-submit-profile",
              {
                method: "POST",
                token,
                body: JSON.stringify({
                  planId: selectedPlan.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  profile: profileSubmission,
                }),
              },
            );

            setConfirmation({
              planName: selectedPlan.name,
              amountInRupees: selectedPlan.amountInRupees,
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              message: verified.message || "Payment verified and profile submitted.",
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
      setError(err.message || "Unable to start payment.");
      setPaying(false);
    }
  }

  if (confirmation) {
    return (
      <main className="account-shell">
        <div className="account-card">
          <CheckCircle2 size={28} />
          <p className="eyebrow">PAYMENT CONFIRMED</p>
          <h1>Subscription active.</h1>
          <p className="account-intro">{confirmation.message}</p>
          <dl className="confirmation-meta">
            <div>
              <dt>Plan</dt>
              <dd>{confirmation.planName}</dd>
            </div>
            <div>
              <dt>Amount</dt>
              <dd>₹{confirmation.amountInRupees}</dd>
            </div>
            <div>
              <dt>Order ID</dt>
              <dd>{confirmation.orderId}</dd>
            </div>
            <div>
              <dt>Payment ID</dt>
              <dd>{confirmation.paymentId}</dd>
            </div>
          </dl>
          <button
            type="button"
            className="button button-dark account-button"
            onClick={() => navigate(returnTo, { replace: true })}
          >
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-shell">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">SUBSCRIPTION & CHECKOUT</p>
          <h1>Select a plan to submit your profile</h1>
          <p>
            Profile for <strong>{profileSubmission.name}</strong> ({profileSubmission.office})
            will be sent for review after payment verification.
          </p>
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={() => navigate(returnTo)}
        >
          <ArrowLeft size={15} /> Back to form
        </button>
      </div>

      <PageStatus message={error} error />

      <section className="dashboard-card">
        {loadingPlans ? (
          <p>Loading subscription plans…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const active = plan.id === selectedPlanId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  className={`p-5 rounded-xl border text-left transition ${
                    active
                      ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900"
                      : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {plan.durationMonths} months
                  </p>
                  <h2 className="text-lg font-semibold mt-1">{plan.name}</h2>
                  <p className="text-2xl font-bold mt-2">₹{plan.amountInRupees}</p>
                  {plan.description && (
                    <p className="text-sm text-slate-600 mt-2">{plan.description}</p>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-4 flex-wrap">
          <span className="inline-flex items-center gap-2 text-sm text-slate-600">
            <ShieldCheck size={16} /> UPI apps, cards, and Razorpay verification
          </span>
          <button
            type="button"
            disabled={!selectedPlan || paying}
            onClick={handlePayAndSubmit}
            className="button button-dark disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {paying
              ? "Opening Razorpay…"
              : selectedPlan
                ? `Pay ₹${selectedPlan.amountInRupees} & submit profile`
                : "Select a plan to pay"}
          </button>
        </div>
      </section>
    </main>
  );
}


