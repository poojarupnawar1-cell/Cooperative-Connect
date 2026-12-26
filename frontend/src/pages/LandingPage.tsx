import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Wrench,
  Sprout,
  Home,
  Star,
  MapPin,
  Clock,
  Scale,
  TrendingUp,
  Award,
  Phone,
  Mail,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { api } from '../services/api';
import { ServiceCategory } from '../types';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Sparkles,
  Wrench,
  Sprout,
  Home,
};

const fallbackServices = [
  { name: 'Electrician', icon: 'Zap', basePrice: 45, description: 'Certified wiring, circuit diagnostics, and smart lighting.' },
  { name: 'Plumber', icon: 'Droplets', basePrice: 40, description: 'Leak repair, pipe fitting, and water heater servicing.' },
  { name: 'Carpenter', icon: 'Hammer', basePrice: 42, description: 'Custom cabinetry, door alignment, and fine woodwork.' },
  { name: 'Painter', icon: 'Paintbrush', basePrice: 35, description: 'Interior & exterior coats, prep, and eco finishes.' },
  { name: 'Cleaner', icon: 'Sparkles', basePrice: 30, description: 'Deep home sanitization and eco-friendly detailing.' },
  { name: 'Home Repair', icon: 'Wrench', basePrice: 38, description: 'Drywall, tiling, locks, and general handyman care.' },
  { name: 'Gardening', icon: 'Sprout', basePrice: 32, description: 'Pruning, lawn care, and organic urban landscaping.' },
  { name: 'Other Household Services', icon: 'Home', basePrice: 30, description: 'Appliance mounting, assembly, and community help.' },
];

export const LandingPage: React.FC = () => {
  const [stats, setStats] = useState({
    verifiedWorkers: 0,
    totalCustomers: 0,
    totalSocieties: 0,
    completedJobs: 0,
  });
  const [categories, setCategories] = useState<ServiceCategory[]>([]);

  useEffect(() => {
    api
      .get('/admin/public-stats')
      .then((res) => {
        if (res.data?.stats) setStats(res.data.stats);
        if (res.data?.categories?.length) setCategories(res.data.categories);
      })
      .catch(() => {
        // Keep graceful fallback display if backend is offline
      });
  }, []);

  const displayedServices = categories.length > 0 ? categories : fallbackServices;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3.5 flex items-center justify-between gap-4">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-emerald-600 transition-colors">
              How It Works
            </a>
            <a href="#services" className="hover:text-emerald-600 transition-colors">
              Services
            </a>
            <a href="#ai-matching" className="hover:text-emerald-600 transition-colors">
              AI Matching
            </a>
            <a href="#benefits" className="hover:text-emerald-600 transition-colors">
              Benefits
            </a>
            <a href="#testimonials" className="hover:text-emerald-600 transition-colors">
              Stories
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-navy-900 hover:bg-slate-100 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20 transition-all"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="gradient-hero text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Cooperative Service & Workforce Platform
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Connecting Skilled Workers with Opportunities.
            </h1>
            <p className="mt-6 text-lg text-slate-300 max-w-2xl leading-relaxed">
              CooperativeConnect unites verified local tradespeople, worker cooperative societies, and households
              through transparent pricing, multi-factor AI matching, and fair work allocation.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-bold text-sm shadow-lg shadow-emerald-500/25 transition-all"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-all"
              >
                Explore Services
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-6 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Cooperative-Verified Pros
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-emerald-400" /> Fair Workload Allocation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" /> Transparent Hourly Rates
              </span>
            </div>
          </motion.div>

          {/* Hero Live AI Matching Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    AI Compatibility Engine
                  </p>
                  <p className="text-base font-bold text-white mt-0.5">Smart Match Breakdown</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500 text-navy-950 text-xs font-extrabold">
                  96% Match
                </span>
              </div>

              <div className="bg-navy-950/70 rounded-2xl p-4 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center">
                      MR
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-white flex items-center gap-1.5">
                        Verified Electrician
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      </p>
                      <p className="text-xs text-slate-400">Metro Artisans Co-op • 8 yrs exp • 4.9★</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-400">$48/hr</span>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
                  <div className="bg-white/5 rounded-xl p-2">
                    <p className="text-[11px] text-slate-400">Skills (30%)</p>
                    <p className="text-sm font-bold text-emerald-300">30 / 30</p>
                  </div>
                  <div className="bg-white/5 rounded-xl p-2">
                    <p className="text-[11px] text-slate-400">Location (20%)</p>
                    <p className="text-sm font-bold text-emerald-300">20 / 20</p>
                  </div>
                  <div className="bg-white/5 rounded-xl p-2">
                    <p className="text-[11px] text-slate-400">Workload (10%)</p>
                    <p className="text-sm font-bold text-emerald-300">10 / 10</p>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  “Strong skill alignment for Electrician; located nearby in North Loop; currently available with
                  low active workload for fair allocation.”
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Verified Local Workers', value: stats.verifiedWorkers || '50+', sub: 'Background & skill checked' },
            { label: 'Cooperative Societies', value: stats.totalSocieties || '12+', sub: 'Community-governed guilds' },
            { label: 'Happy Households', value: stats.totalCustomers || '240+', sub: 'Transparent service ratings' },
            { label: 'Completed Services', value: stats.completedJobs || '580+', sub: 'Fairly allocated & tracked' },
          ].map((item) => (
            <div key={item.label} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-card">
              <p className="font-display text-3xl font-extrabold text-emerald-600">{item.value}</p>
              <p className="mt-1 font-semibold text-sm text-navy-950">{item.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Workflow</span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-navy-950">
              How CooperativeConnect Works
            </h2>
            <p className="mt-3 text-slate-600">
              From smart service requests to verified completion, every step is transparent and cooperative-backed.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Describe Your Service Need',
                desc: 'Select a category, enter your city/area, preferred date & time slot, and describe your requirements.',
                icon: MapPin,
              },
              {
                step: '02',
                title: 'AI-Assisted Worker Matching',
                desc: 'Our weighted backend scoring engine evaluates skills, proximity, availability, experience, ratings, and workload.',
                icon: Sparkles,
              },
              {
                step: '03',
                title: 'Book, Track & Review',
                desc: 'Confirm transparent pricing, receive real-time booking notifications, and rate completed services.',
                icon: CheckCircle2,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 p-7 bg-slate-50/50 hover:bg-white hover:shadow-soft transition-all"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-display text-2xl font-extrabold text-slate-300">{item.step}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-navy-950">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular Services */}
      <section id="services" className="py-20 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Service Directory</span>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-navy-950">
                Popular Household & Community Services
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Book a verified worker <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {displayedServices.map((cat) => {
              const Icon = iconMap[cat.icon] || Wrench;
              return (
                <div
                  key={cat.name}
                  className="bg-white rounded-2xl border border-slate-200 p-6 hover:border-emerald-300 hover:shadow-soft transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-base text-navy-950">{cat.name}</h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{cat.description}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Base Rate</span>
                    <span className="font-bold text-emerald-700">From ${cat.basePrice}/visit</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI-Powered Matching Explanation */}
      <section id="ai-matching" className="py-20 bg-navy-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Explainable AI Engine
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
              Intelligent, Unbiased Worker Compatibility Scoring
            </h2>
            <p className="mt-4 text-slate-300 leading-relaxed">
              Unlike opaque gig marketplaces that reward pay-to-play ads, CooperativeConnect calculates a transparent
              0–100 compatibility score directly from verified worker profiles, real-time workload, and location proximity.
            </p>
            <div className="mt-8 grid sm:grid-cols-2 gap-4">
              {[
                { label: 'Skills & Category Fit', weight: '30%' },
                { label: 'Location Proximity', weight: '20%' },
                { label: 'Real-Time Availability', weight: '20%' },
                { label: 'Verified Experience', weight: '10%' },
                { label: 'Customer Ratings', weight: '10%' },
                { label: 'Current Workload Balance', weight: '10%' },
              ].map((factor) => (
                <div
                  key={factor.label}
                  className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 flex items-center justify-between"
                >
                  <span className="text-sm text-slate-200">{factor.label}</span>
                  <span className="text-sm font-extrabold text-emerald-400">{factor.weight}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-emerald-900/40 to-navy-900 border border-emerald-500/30 p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300">
                <Scale className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Why Choose CooperativeConnect?</h3>
                <p className="text-sm text-slate-300 mt-1">
                  Cooperative societies verify credentials, ensure fair job rotation among qualified members, and
                  forecast neighborhood demand using historical booking analytics.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-300">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Data-Driven Demand Forecasting</h3>
                <p className="text-sm text-slate-300 mt-1">
                  Cooperatives and administrators inspect monthly service trends and city-level supply gaps to onboard
                  workers before seasonal surges hit.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits for Workers & Customers */}
      <section id="benefits" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/40 p-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-4">
              <Award className="w-4 h-4" /> For Skilled Workers & Societies
            </div>
            <h3 className="font-display text-2xl font-bold text-navy-950">Dignified, Fair Work Allocation</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {[
                'Showcase verified credentials, cooperative badges, and transparent hourly rates.',
                'Fair-allocation algorithm rotates jobs equitably based on active workload.',
                'Toggle real-time availability and manage bookings, history, and monthly earnings.',
                'Build long-term trust with verified customer ratings and responses.',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-900 text-white text-xs font-bold mb-4">
              <Users className="w-4 h-4" /> For Households & Communities
            </div>
            <h3 className="font-display text-2xl font-bold text-navy-950">Trusted Help, Matched in Seconds</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {[
                'Search verified local workers by skill, city, area, and minimum rating.',
                'Submit service requests to receive explainable AI-ranked worker recommendations.',
                'Track live booking status from pending request to completed job.',
                'Submit verified reviews after completion and track any support complaints.',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">Community Voices</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-navy-950">
              Trusted by Workers, Cooperatives & Households
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote:
                  'AI matching connected us with a verified master electrician 10 minutes away. Transparent pricing and zero surprises.',
                author: 'Maya Lin',
                role: 'Homeowner • Austin, TX',
              },
              {
                quote:
                  'Since joining Metro Artisans Cooperative on CooperativeConnect, my weekly bookings stay steady without bidding wars.',
                author: 'Marcus Rivera',
                role: 'Master Electrician • Verified Worker',
              },
              {
                quote:
                  'The fair allocation queue and demand forecasting help our society verify new members and balance workloads.',
                author: 'Metro Artisans Guild',
                role: 'Registered Cooperative Society',
              },
            ].map((t) => (
              <div key={t.author} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
                <div className="flex gap-1 text-amber-400 mb-3">
                  {[...Array(5)].map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <p className="font-bold text-sm text-navy-950">{t.author}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-950 text-slate-300 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <BrandLogo darkText={false} />
            <p className="mt-4 text-sm text-slate-400 max-w-md leading-relaxed">
              CooperativeConnect is an AI-powered cooperative service & workforce management platform built for fair
              local employment and dependable household care.
            </p>
          </div>
          <div>
            <h4 className="font-display font-bold text-white text-sm mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/register" className="hover:text-emerald-400 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition-colors">
                  User Login
                </Link>
              </li>
              <li>
                <Link to="/admin-login" className="hover:text-emerald-400 transition-colors">
                  Admin Portal
                </Link>
              </li>
              <li>
                <a href="#services" className="hover:text-emerald-400 transition-colors">
                  Service Categories
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-bold text-white text-sm mb-4">Contact</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400" /> support@cooperativeconnect.com
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400" /> +1 (555) 234-8900
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" /> Austin, TX & Seattle, WA
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-8 border-t border-white/10 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} CooperativeConnect. All rights reserved.</span>
          <span>Empowering Worker Cooperatives with Explainable AI</span>
        </div>
      </footer>
    </div>
  );
};
