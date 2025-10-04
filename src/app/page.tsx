'use client';

import {
  ArrowRight,
  ShieldCheck,
  Globe,
  BarChart,
  FileText,
  User,
  CreditCard,
  CheckCircle,
} from 'lucide-react';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import FeatureHighlight from '@/components/FeatureHighlight';

export default function HomePage() {
  const features = [
    {
      icon: <FileText className="h-6 w-6 text-yellow-500" />,
      title: 'Lightning Fast',
      description: 'Generate professional invoices in under 10 seconds.',
      color: 'bg-yellow-50 dark:bg-yellow-900/10',
    },
    {
      icon: <Globe className="h-6 w-6 text-teal-500" />,
      title: 'Multi-Currency',
      description: 'Support for 20+ currencies and global payment methods.',
      color: 'bg-teal-50 dark:bg-teal-900/10',
    },
    {
      icon: <BarChart className="h-6 w-6 text-indigo-500" />,
      title: 'Real-Time Analytics',
      description: 'Track payments and business performance in real-time.',
      color: 'bg-indigo-50 dark:bg-indigo-900/10',
    },
    {
      icon: <ShieldCheck className="h-6 w-6 text-purple-500" />,
      title: 'Unlimited Templates',
      description: 'Customizable templates for any business need.',
      color: 'bg-purple-50 dark:bg-purple-900/10',
    },
  ];

  const steps = [
    {
      title: 'Sign up in seconds',
      description: 'Start with our free plan or choose our pro plan for advanced features.',
      icon: <User className="h-5 w-5 text-indigo-600" />,
      step: 'Step 1',
      bg: 'bg-indigo-50 dark:bg-indigo-900/10',
      border: 'border-indigo-200 dark:border-indigo-700',
    },
    {
      title: 'Manage billing',
      description: 'Automate invoices and recurring billing with ease.',
      icon: <CreditCard className="h-5 w-5 text-emerald-600" />,
      step: 'Step 2',
      bg: 'bg-emerald-50 dark:bg-emerald-900/10',
      border: 'border-emerald-200 dark:border-emerald-700',
    },
    {
      title: 'Simplify workflow',
      description: 'Track payments and cash flow in real-time.',
      icon: <CheckCircle className="h-5 w-5 text-amber-500" />,
      step: 'Step 3',
      bg: 'bg-amber-50 dark:bg-amber-900/10',
      border: 'border-amber-200 dark:border-amber-700',
    },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative py-24 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-gray-950 dark:to-gray-900 overflow-hidden">
        <div className="absolute inset-0 -z-10 blur-3xl bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-200 opacity-50 dark:opacity-20"></div>
        <div className="max-w-5xl mx-auto text-center px-4">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Link
              href="/dashboard"
              className="inline-flex items-center mb-6 px-6 py-2 text-sm font-semibold rounded-full 
                    bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md
                    hover:from-indigo-700 hover:to-purple-700 
                    hover:shadow-xl hover:scale-105 transition-all duration-300 ease-in-out"
            >
              Create Invoice Now <ArrowRight className="ml-2 w-4 h-4" />
            </Link>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight dark:text-white">
              Generate professional{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 text-transparent bg-clip-text">
                invoices
              </span>{' '}
              in seconds
            </h1>
            <p className="mt-5 text-lg text-gray-700 dark:text-gray-300 max-w-2xl mx-auto">
              Transform your billing process with AI-powered invoice generation. Create stunning, professional invoices that impress clients and get you paid faster.
            </p>
            <div className="mt-6">
              <Link
                href="/dashboard"
                className="inline-flex items-center px-6 py-3 text-sm font-semibold 
  bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl 
  shadow-lg hover:from-purple-700 hover:to-pink-700 hover:shadow-xl 
  hover:scale-105 active:scale-100 transition-transform duration-300"
              >
                Get started free <ArrowRight className="ml-2 w-4 h-4" />
              </Link>

            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-white dark:bg-gray-950">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 px-6">
          {features.map((feature, i) => (
            <FeatureHighlight key={i} {...feature} />
          ))}
        </div>
      </section>

      {/* Illustration */}
      <section className="py-16 bg-gradient-to-t from-purple-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div className="relative px-6">
          <div className="relative bg-gradient-to-br from-white to-gray-100 dark:from-gray-800 dark:to-gray-900 p-4 md:p-8 rounded-2xl shadow-xl border border-border hover:shadow-glow transition-all duration-500 group">
            <Image
              src="/invoice.jpg"
              width={1200}
              height={800}
              alt="Invoice dashboard preview"
              className="w-full h-auto rounded-lg group-hover:scale-[1.02] transition-transform duration-500"
            />
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20 bg-white dark:bg-gray-950">
        <div className="max-w-6xl mx-auto text-center px-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold dark:text-white">
            Professional invoices in minutes, not hours
          </h2>
          <p className="mt-4 text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            One click is all it takes to create, download, share, or print invoices. Simplify your workflow and save valuable time with our intuitive platform.
          </p>

          <motion.div
            className="mt-16 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ staggerChildren: 0.2 }}
          >
            {steps.map((step, i) => (
              <motion.div
                key={i}
                className={`rounded-2xl p-6 border ${step.bg} ${step.border} dark:bg-opacity-30 shadow-md transition hover:shadow-xl hover:scale-[1.02]`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
              >
                <div className="flex items-center mb-4 space-x-3">
                  {step.icon}
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{step.step}</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{step.title}</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{step.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </>
  );
}
