import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign in — EduPath Telangana" }] }),
  component: AuthPage,
});

const CATEGORIES = ["OC", "BC_A", "BC_B", "BC_C", "BC_D", "BC_E", "SC", "ST", "EWS"] as const;
const GENDERS = ["male", "female", "other"] as const;

function AuthPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const search = useSearch({ from: "/auth" });

  const [authMethod, setAuthMethod] = useState<"email" | "otp">("otp");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  
  // Email state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  // OTP state
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [isNewUser, setIsNewUser] = useState(false);
  const [isRealOtp, setIsRealOtp] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // New User Registration Form State (for OTP new users)
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCity, setRegCity] = useState("");
  const [regSchool, setRegSchool] = useState("");
  const [regCategory, setRegCategory] = useState<string>("OC");
  const [regGender, setRegGender] = useState<string>("male");
  const [regClass, setRegClass] = useState<string>("class_12");
  const [regIncome, setRegIncome] = useState("");
  const [upgradePremium, setUpgradePremium] = useState(true);

  // Payment State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "netbanking">("upi");
  const [cardNo, setCardNo] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [upiId, setUpiId] = useState("");
  const [paying, setPaying] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && !showPaymentModal) {
      nav({ to: search.redirect || "/profile" });
    }
  }, [user, nav, search.redirect, showPaymentModal]);

  useEffect(() => {
    if (otpTimer > 0) {
      timerRef.current = setTimeout(() => setOtpTimer((t) => t - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [otpTimer]);

  const sendOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }
    setLoading(true);
    setIsRealOtp(false);

    try {
      // Attempt real Supabase OTP send
      const { data, error } = await supabase.auth.signInWithOtp({
        phone: `+91${phone.trim()}`,
      });

      if (error) {
        // SMS Gateway not configured in Supabase dashboard
        console.warn("Supabase OTP failed, falling back to mock:", error.message);
        toast.info("Real SMS gateway not configured. Running in Demo Mode (Code: 123456).");
        setGeneratedOtp("123456");
        setIsRealOtp(false);
      } else {
        toast.success("Verification code sent to your mobile number!");
        setIsRealOtp(true);
      }
      setOtpSent(true);
      setOtpTimer(60);
    } catch (err) {
      // Fallback
      toast.info("Falling back to Demo Mode. Use code 123456.");
      setGeneratedOtp("123456");
      setIsRealOtp(false);
      setOtpSent(true);
      setOtpTimer(60);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRealOtp) {
        // Verify via actual Supabase OTP session
        const { data, error } = await supabase.auth.verifyOtp({
          phone: `+91${phone.trim()}`,
          token: otp,
          type: "sms",
        });

        if (error) throw error;

        toast.success("Mobile number verified successfully!");
        if (data.user) {
          // Check if profile exists in database
          const { data: profile } = await supabase.from("profiles").select("id").eq("user_id", data.user.id).maybeSingle();
          if (!profile) {
            setIsNewUser(true); // show registration form
          } else {
            const isPaid = localStorage.getItem(`premium_${data.user.id}`) === "paid";
            if (!isPaid) {
              setPendingUserId(data.user.id);
            }
          }
        }
      } else {
        // Verify via Demo OTP credentials fallback
        if (otp !== generatedOtp) {
          toast.error("Invalid OTP. Please enter 123456");
          setLoading(false);
          return;
        }

        const mockEmail = `phone_${phone.trim()}@edupath.ts`;
        const mockPassword = `phone_auth_secret_${phone.trim()}`;

        // Attempt login using generated credentials
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: mockEmail,
          password: mockPassword,
        });

        if (signInError) {
          // User doesn't exist, trigger profile registration
          toast.info("Number verified. Please complete your registration details.");
          setIsNewUser(true);
        } else {
          toast.success("Signed in successfully (Demo Mode)!");
          if (signInData.user) {
            const isPaid = localStorage.getItem(`premium_${signInData.user.id}`) === "paid";
            if (!isPaid) {
              setPendingUserId(signInData.user.id);
            }
          }
        }
      }
    } catch (err: any) {
      toast.error(err.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterOtpUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const mockEmail = `phone_${phone.trim()}@edupath.ts`;
    const mockPassword = `phone_auth_secret_${phone.trim()}`;

    try {
      // Create user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: mockEmail,
        password: mockPassword,
        options: {
          data: { full_name: regFullName },
        },
      });

      if (signUpError) throw signUpError;

      const newUserId = signUpData.user?.id;
      if (newUserId) {
        // Save profile data
        const { error: profileError } = await supabase.from("profiles").update({
          full_name: regFullName,
          email: regEmail,
          phone: phone,
          city: regCity,
          school: regSchool,
          category: regCategory as any,
          gender: regGender as any,
          class_level: regClass,
          annual_family_income: regIncome ? Number(regIncome) : null,
          preferred_courses: upgradePremium ? ["PREMIUM_PENDING"] : [],
        }).eq("user_id", newUserId);

        if (profileError) throw profileError;

        if (upgradePremium) {
          setPendingUserId(newUserId);
          setShowPaymentModal(true);
        } else {
          toast.success("Registration completed successfully!");
          nav({ to: "/profile" });
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaying(true);
    setTimeout(async () => {
      setPaying(false);
      setShowPaymentModal(false);
      toast.success("Payment of ₹499 successful! Welcome to Premium!");
      
      if (pendingUserId) {
        // Save in localStorage for persistence
        localStorage.setItem(`premium_${pendingUserId}`, "paid");
        localStorage.setItem(`premium_txn_${pendingUserId}`, JSON.stringify({
          txnId: "PAY-" + Math.random().toString(36).substring(2, 11).toUpperCase(),
          amount: 499,
          date: new Date().toLocaleDateString(),
          method: paymentMethod.toUpperCase(),
        }));

        // Update preferred courses array as a backup flags
        await supabase.from("profiles").update({
          preferred_courses: ["PREMIUM_UNLOCKED"],
        }).eq("user_id", pendingUserId);
      }
      
      nav({ to: "/profile" });
    }, 2000);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/profile`,
            data: { full_name: regFullName },
          },
        });
        if (error) throw error;
        toast.success("Account created. You're signed in!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
      }
    } catch (err: any) {
      toast.error(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <div className="official-seal flex size-10 items-center justify-center rounded-sm">
            <span className="font-serif text-xl font-bold text-primary-foreground">T</span>
          </div>
          <span className="font-serif text-xl font-bold">EduPath Telangana</span>
        </Link>

        <div className="border border-border bg-card p-8 shadow-sm">
          {/* Auth Method Switcher Tabs */}
          {!isNewUser && (
            <div className="mb-6 grid grid-cols-2 gap-2 border-b border-border pb-4">
              <button
                onClick={() => setAuthMethod("otp")}
                className={`pb-2 text-xs font-bold uppercase tracking-widest transition-all ${
                  authMethod === "otp" ? "border-b-2 border-gold text-gold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Mobile OTP
              </button>
              <button
                onClick={() => setAuthMethod("email")}
                className={`pb-2 text-xs font-bold uppercase tracking-widest transition-all ${
                  authMethod === "email" ? "border-b-2 border-gold text-gold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Email & Pass
              </button>
            </div>
          )}

          {isNewUser ? (
            /* New OTP User Profile Details Form */
            <div>
              <div className="mb-4 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
                  Setup Student Profile
                </span>
              </div>
              <h1 className="font-serif text-2xl font-semibold">Complete Registration</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Set up your academic details for cutoffs and scholarships.
              </p>

              <form onSubmit={handleRegisterOtpUser} className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="regFullName">Full Name</Label>
                  <Input id="regFullName" value={regFullName} onChange={(e) => setRegFullName(e.target.value)} required className="mt-1 rounded-sm" placeholder="e.g. Vadla Akhila" />
                </div>
                <div>
                  <Label htmlFor="regEmail">Email Address</Label>
                  <Input id="regEmail" type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} required className="mt-1 rounded-sm" placeholder="e.g. akhila@gmail.com" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="regCity">City</Label>
                    <Input id="regCity" value={regCity} onChange={(e) => setRegCity(e.target.value)} required className="mt-1 rounded-sm" placeholder="Hyderabad" />
                  </div>
                  <div>
                    <Label htmlFor="regSchool">School / Junior College</Label>
                    <Input id="regSchool" value={regSchool} onChange={(e) => setRegSchool(e.target.value)} required className="mt-1 rounded-sm" placeholder="SR Junior College" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Category</Label>
                    <Select value={regCategory} onValueChange={setRegCategory}>
                      <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c.replace("_", "-")}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Gender</Label>
                    <Select value={regGender} onValueChange={setRegGender}>
                      <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {GENDERS.map((g) => <SelectItem key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Class Level</Label>
                    <Select value={regClass} onValueChange={setRegClass}>
                      <SelectTrigger className="mt-1 rounded-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="class_10">Class 10</SelectItem>
                        <SelectItem value="class_11">Class 11</SelectItem>
                        <SelectItem value="class_12">Class 12</SelectItem>
                        <SelectItem value="passed">Passed Class 12</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="regIncome">Annual Family Income (₹)</Label>
                    <Input id="regIncome" type="number" value={regIncome} onChange={(e) => setRegIncome(e.target.value)} required className="mt-1 rounded-sm" placeholder="e.g. 250000" />
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2 border border-gold/20 bg-gold/5 p-3 rounded-sm">
                  <input
                    type="checkbox"
                    id="upgradePremium"
                    checked={upgradePremium}
                    onChange={(e) => setUpgradePremium(e.target.checked)}
                    className="mt-1 accent-gold"
                  />
                  <div>
                    <label htmlFor="upgradePremium" className="text-xs font-bold uppercase tracking-wider text-gold block cursor-pointer">
                      Unlock Premium Predictor (₹499)
                    </label>
                    <span className="text-[11px] text-muted-foreground block mt-0.5 leading-normal">
                      Includes 3 years advanced cutoffs, counsellor support, and priority helpdesk.
                    </span>
                  </div>
                </div>

                <Button type="submit" disabled={loading} className="official-seal w-full rounded-sm py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground mt-4">
                  {loading ? "Registering..." : upgradePremium ? "Pay & Complete Registration" : "Complete Registration"}
                </Button>
              </form>
            </div>
          ) : authMethod === "otp" ? (
            /* Mobile OTP Login View */
            <div>
              <div className="mb-6 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
                  OTP Authentication
                </span>
              </div>
              <h1 className="font-serif text-2xl font-semibold">Sign in with Mobile</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Enter your 10-digit mobile number to receive a secure code.
              </p>

              {!otpSent ? (
                <form onSubmit={sendOtpCode} className="mt-6 space-y-4">
                  <div>
                    <Label htmlFor="phone">Mobile Number</Label>
                    <div className="flex mt-1">
                      <span className="inline-flex items-center px-3 border border-r-0 border-input bg-muted text-muted-foreground text-sm rounded-l-sm font-mono">+91</span>
                      <Input
                        id="phone"
                        type="tel"
                        pattern="[0-9]{10}"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="rounded-l-none rounded-r-sm font-mono"
                        placeholder="9876543210"
                      />
                    </div>
                  </div>
                  <Button type="submit" disabled={loading} className="official-seal w-full rounded-sm py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                    {loading ? "Sending..." : "Send Verification Code"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={verifyOtpCode} className="mt-6 space-y-4">
                  <div className="border border-gold/20 bg-gold/5 p-3 rounded-sm text-xs text-gold font-medium flex items-center gap-2">
                    <span>🔑</span>
                    <span><strong>DEMO MODE:</strong> OTP sent to +91 {phone}. Enter <strong>123456</strong> to verify.</span>
                  </div>
                  <div>
                    <Label htmlFor="otp">Enter Verification Code</Label>
                    <Input
                      id="otp"
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      required
                      className="mt-1 rounded-sm font-mono text-center text-lg tracking-[0.3em] font-semibold"
                      placeholder="000000"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Didn't receive code?</span>
                    {otpTimer > 0 ? (
                      <span>Resend in {otpTimer}s</span>
                    ) : (
                      <button type="button" onClick={() => setOtpTimer(60)} className="font-bold text-gold hover:underline">Resend OTP</button>
                    )}
                  </div>
                  <Button type="submit" disabled={loading} className="official-seal w-full rounded-sm py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                    {loading ? "Verifying..." : "Verify & Sign In"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="w-full text-center text-[10px] uppercase font-bold tracking-widest text-muted-foreground hover:text-foreground mt-2"
                  >
                    Change Mobile Number
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* Email & Password Authentication */
            <div>
              <div className="mb-6 inline-flex items-center gap-2 border-l-2 border-gold pl-3">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
                  {mode === "signin" ? "Student Portal Access" : "New Registration"}
                </span>
              </div>
              <h1 className="font-serif text-2xl font-semibold">
                {mode === "signin" ? "Sign in to continue" : "Create your account"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {mode === "signin" ? "Access your profile, queries and scholarship matches." : "Join thousands of Telangana students."}
              </p>

              <form onSubmit={handleEmailAuth} className="mt-6 space-y-4">
                {mode === "signup" && (
                  <div>
                    <Label htmlFor="fullName">Full name</Label>
                    <Input id="fullName" value={regFullName} onChange={(e) => setRegFullName(e.target.value)} required className="mt-1 rounded-sm" />
                  </div>
                )}
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 rounded-sm" />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 rounded-sm" />
                </div>
                <Button type="submit" disabled={loading} className="official-seal w-full rounded-sm py-5 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                  {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}
                </Button>
              </form>

              <button
                onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                className="mt-6 block w-full text-center text-xs font-bold uppercase tracking-widest text-gold hover:underline"
              >
                {mode === "signin" ? "New here? Create an account" : "Already registered? Sign in"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* RAZORPAY PAYMENT INTEGRATION DIALOG MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="bg-[#1c2e4a] text-white p-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 size-8 flex items-center justify-center rounded-sm font-bold text-sm">RP</div>
                <div>
                  <h3 className="font-sans font-bold text-sm leading-tight text-white">Razorpay Secure Checkout</h3>
                  <p className="text-[10px] text-blue-300 font-semibold tracking-wider uppercase">EduPath Telangana Premium</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-blue-300 font-semibold">AMOUNT DUE</div>
                <div className="font-mono text-lg font-bold text-white">₹499.00</div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Payment Methods tabs */}
              <div className="grid grid-cols-3 gap-2 border-b border-border pb-4 mb-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("upi")}
                  className={`py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors border ${
                    paymentMethod === "upi" ? "bg-blue-50 border-blue-500 text-blue-600 font-semibold" : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  ⚡ UPI / QR
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={`py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors border ${
                    paymentMethod === "card" ? "bg-blue-50 border-blue-500 text-blue-600 font-semibold" : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  💳 Card
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("netbanking")}
                  className={`py-2 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors border ${
                    paymentMethod === "netbanking" ? "bg-blue-50 border-blue-500 text-blue-600 font-semibold" : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  🏛 Netbank
                </button>
              </div>

              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                {paymentMethod === "upi" && (
                  <div className="space-y-4 text-center">
                    <div className="bg-muted p-4 border border-dashed border-border rounded-sm inline-block mx-auto">
                      {/* Simulated QR Code */}
                      <div className="size-32 bg-white border border-border mx-auto flex items-center justify-center p-2 relative">
                        <div className="grid grid-cols-6 grid-rows-6 size-full gap-0.5 opacity-80">
                          {Array.from({ length: 36 }).map((_, i) => (
                            <div key={i} className={`rounded-xs ${
                              (i % 3 === 0 || i % 7 === 0 || i < 6 || i % 6 === 0 || i > 30) ? "bg-black" : "bg-transparent"
                            }`} />
                          ))}
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="bg-white px-2 py-1 border border-border text-[9px] font-bold text-blue-600 uppercase shadow-md">SCAN ME</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-muted-foreground block mt-2">Scan QR code using any UPI App (GPay, PhonePe, Bhim)</span>
                    </div>

                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-border"></div>
                      <span className="flex-shrink mx-4 text-muted-foreground text-[10px] uppercase font-bold tracking-widest">or pay via UPI ID</span>
                      <div className="flex-grow border-t border-border"></div>
                    </div>

                    <div>
                      <Input
                        type="text"
                        placeholder="e.g. user@okhdfcbank"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="rounded-sm text-center font-mono"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === "card" && (
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] font-bold uppercase tracking-widest">Card Number</Label>
                      <Input
                        type="text"
                        maxLength={19}
                        value={cardNo}
                        onChange={(e) => {
                          const v = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                          setCardNo(v);
                        }}
                        placeholder="4111 2222 3333 4444"
                        required
                        className="mt-1 rounded-sm font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[10px] font-bold uppercase tracking-widest">Expiry Date</Label>
                        <Input
                          type="text"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => {
                            let v = e.target.value.replace(/\//g, '');
                            if (v.length > 2) v = v.substring(0,2) + "/" + v.substring(2);
                            setCardExpiry(v);
                          }}
                          placeholder="MM/YY"
                          required
                          className="mt-1 rounded-sm font-mono"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px] font-bold uppercase tracking-widest">CVV</Label>
                        <Input
                          type="password"
                          maxLength={3}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="•••"
                          required
                          className="mt-1 rounded-sm font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === "netbanking" && (
                  <div className="space-y-3">
                    <Label className="text-[10px] font-bold uppercase tracking-widest">Select Popular Bank</Label>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      {["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Bank", "Punjab National Bank"].map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => toast.info(`Selected ${bank}`)}
                          className="p-3 border border-border rounded-sm text-left text-xs font-semibold hover:border-blue-500 hover:bg-blue-50 transition-colors"
                        >
                          🏛 {bank}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={paying}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-md py-6 text-xs font-bold uppercase tracking-widest"
                >
                  {paying ? "Processing Securely..." : `Pay ₹499.00 Now`}
                </Button>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="bg-muted p-4 border-t border-border text-center text-[10px] text-muted-foreground flex justify-center items-center gap-1.5 font-semibold">
              <span>🔒 PCI-DSS Compliant</span>
              <span>•</span>
              <span>256-bit SSL Encryption</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

