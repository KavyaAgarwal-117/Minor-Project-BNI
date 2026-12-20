"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";

const Home = () => {
  const router = useRouter();

  // Check login status synchronously on client
  const [isLoggedIn] = useState(() => {
    if (typeof window !== "undefined") {
      return Boolean(localStorage.getItem("token"));
    }
    return false;
  });

  // Interactive Hero Preview tab state: "meetings" | "board" | "members"
  const [previewTab, setPreviewTab] = useState("board");

  // Interactive FAQ Accordion state
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const handleCtaClick = () => {
    if (isLoggedIn) {
      router.push("/browse-circle");
    } else {
      router.push("/signup");
    }
  };

  const faqs = [
    {
      q: "What are Circles and how do they work?",
      a: "Circles are interest-based communities where people come together to share updates, post on member notification boards, and attend scheduled online and offline meetings.",
    },
    {
      q: "Who can schedule online and offline meetings?",
      a: "Circle Admins (creators) have full scheduling permissions to host virtual video calls (with meeting links) or physical gatherings (with venue locations and addresses).",
    },
    {
      q: "Can regular members post on the notification board?",
      a: "Yes! Every member who has joined a circle can post announcements, reminders, urgent updates, and discussions on the circle's live notification board.",
    },
    {
      q: "How can I leave a circle?",
      a: "To prevent accidental departures, members can safely leave circles from their dedicated Dashboard page after a confirmation prompt.",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* ================= STICKY HEADER ================= */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div
            onClick={() => router.push("/")}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xl font-black shadow-sm">
              ◎
            </div>
            <span className="text-xl font-extrabold text-gray-900 tracking-tight">
              Global Business Network
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-gray-600">
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-blue-600 transition-colors">
              How It Works
            </a>
            <a href="#preview" className="hover:text-blue-600 transition-colors">
              Live Preview
            </a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <>
                <button
                  onClick={() => router.push("/browse-circle")}
                  className="px-4 py-2 text-sm font-semibold rounded-xl text-gray-700 hover:bg-gray-100 transition"
                >
                  Browse Circles
                </button>
                <button
                  onClick={() => router.push("/dashboard")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
                >
                  Dashboard →
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => router.push("/login")}
                  className="px-4 py-2 text-sm font-semibold rounded-xl text-gray-700 hover:bg-gray-100 transition"
                >
                  Log In
                </button>
                <button
                  onClick={() => router.push("/signup")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
                >
                  Get Started Free
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28 bg-gradient-to-b from-white to-gray-50">
        {/* Decorative background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 sm:w-[600px] h-96 sm:h-[600px] bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-72 h-72 bg-indigo-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Announcement Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-700 shadow-xs">
              <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-ping" />
              <span>Community 2.0 • Meetings & Live Notification Board</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight leading-tight">
              Where Communities Gather, Connect, and Grow Together.
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-2xl mx-auto">
              Discover interest-based circles, schedule online video sessions and offline meetups,
              and collaborate on live member notice boards.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                onClick={handleCtaClick}
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all"
              >
                {isLoggedIn ? "Go to Browse Circles →" : "Join Your First Circle — It&apos;s Free"}
              </button>
              <button
                onClick={() => router.push(isLoggedIn ? "/add-circle" : "/login")}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white hover:bg-gray-100 text-gray-800 font-bold text-base border border-gray-300 shadow-xs transition"
              >
                + Create a Circle
              </button>
            </div>

            {/* Social Proof */}
            <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-500 font-medium">
              <span className="flex items-center gap-1.5">
                <span className="text-green-500 text-base">✓</span> Free to Join & Create
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-green-500 text-base">✓</span> Online & Offline Meetings
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-green-500 text-base">✓</span> Real-Time Member Notice Board
              </span>
            </div>
          </div>

          
        </div>
      </section>

      {/* ================= PLATFORM STATS ================= */}
      <section className="bg-white border-y border-gray-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-blue-600">100%</p>
              <p className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">
                Community Driven
              </p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-indigo-600">2-Way</p>
              <p className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">
                Online & Offline Meetings
              </p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-purple-600">Live</p>
              <p className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">
                Member Notice Board
              </p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold text-emerald-600">Safe</p>
              <p className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">
                Confirmed Membership
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CORE FEATURES SECTION ================= */}
      <section id="features" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Powerful Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-2">
              Everything Your Community Needs to Flourish
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-3">
              Designed from the ground up for seamless communication, scheduling, and community
              collaboration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-white border border-gray-200 rounded-3xl p-8 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mb-6">
                  📢
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Interactive Notification Board
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Every circle member can post announcements, reminders, and urgent updates. Keep
                  all members aligned with categorized color badges and real-time feeds.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center text-xs font-bold text-blue-600">
                <span>Member-driven announcements →</span>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="bg-white border border-gray-200 rounded-3xl p-8 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-2xl mb-6">
                  🌐
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Online Video Meetings
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Admins can schedule video conferences with direct link integration (Google Meet,
                  Zoom, Teams). Members join with a single click at the scheduled time.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center text-xs font-bold text-indigo-600">
                <span>One-click video conferences →</span>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="bg-white border border-gray-200 rounded-3xl p-8 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mb-6">
                  📍
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Offline In-Person Gatherings
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Bridge the virtual world into real life. Schedule local physical meetups with
                  clear venue details, room directions, and physical meeting itineraries.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-gray-100 flex items-center text-xs font-bold text-emerald-600">
                <span>Physical venue coordinates →</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how-it-works" className="py-20 bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Simple 3-Step Journey
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-2">
              How Global Business Network Works
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-3">
              From finding communities to hosting in-person and virtual gatherings in minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="relative p-6 rounded-3xl bg-gray-50 border border-gray-200">
              <span className="text-4xl font-black text-blue-200 mb-3 block">01</span>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Find or Build</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Browse all public circles matching your interests, or create your own custom circle
                in under a minute.
              </p>
            </div>

            <div className="relative p-6 rounded-3xl bg-gray-50 border border-gray-200">
              <span className="text-4xl font-black text-indigo-200 mb-3 block">02</span>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Join & Engage</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Become a member to post notices on the community board, connect with organizers, and
                view member feeds.
              </p>
            </div>

            <div className="relative p-6 rounded-3xl bg-gray-50 border border-gray-200">
              <span className="text-4xl font-black text-emerald-200 mb-3 block">03</span>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Meet & Flourish</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Attend scheduled online video calls or meet in-person at physical venues organized by
                circle admins.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= INTERACTIVE FAQ ACCORDION ================= */}
      <section id="faq" className="py-20 bg-gray-50 border-t border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">
              Everything You Need to Know
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={faq.q}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden transition shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(i)}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-bold text-gray-900 text-base hover:bg-gray-50 transition"
                >
                  <span>{faq.q}</span>
                  <span
                    className={`text-xl text-blue-600 transition-transform duration-200 ${
                      openFaq === i ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5 pt-1 text-sm text-gray-600 leading-relaxed border-t border-gray-100 bg-gray-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CALL TO ACTION BANNER ================= */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight">
            Ready to find your circle or start your community?
          </h2>
          <p className="text-base sm:text-lg text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Join members gathering in circles every day to learn, network, and grow together.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => router.push(isLoggedIn ? "/browse-circle" : "/signup")}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-white text-blue-700 font-extrabold text-base hover:bg-blue-50 transition shadow-lg"
            >
              Explore All Circles →
            </button>
            <button
              onClick={() => router.push(isLoggedIn ? "/dashboard" : "/login")}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/20 backdrop-blur-sm transition"
            >
              {isLoggedIn ? "Open Dashboard" : "Sign In to Your Account"}
            </button>
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="bg-white border-t border-gray-200 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
              ◎
            </div>
            <span className="font-bold text-gray-800 text-sm">Global Business Network</span>
            <span>• © {new Date().getFullYear()} All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 font-semibold">
            <a href="/browse-circle" className="hover:text-blue-600 transition">
              Browse
            </a>
            <a href="/dashboard" className="hover:text-blue-600 transition">
              Dashboard
            </a>
            <a href="/login" className="hover:text-blue-600 transition">
              Login
            </a>
            <a href="/signup" className="hover:text-blue-600 transition">
              Sign Up
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
