'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import {
  ArrowRight,
  Wallet,
  Gift,
  ReceiptText,
  Info,
  MapPin,
} from 'lucide-react';

export default function ElectronicWallet() {
  const t = useTranslations('ElectronicWallet');

  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;

    if (!section) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    if (
      reducedMotion.matches ||
      !('IntersectionObserver' in window)
    ) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  const benefits = [
    {
      icon: ReceiptText,
      title: t('benefits.orders.title'),
      description: t('benefits.orders.description'),
      color: 'bg-blue-100 text-blue-800',
    },
    {
      icon: Gift,
      title: t('benefits.rewards.title'),
      description: t('benefits.rewards.description'),
      color: 'bg-lime-100 text-lime-700',
    },
    {
      icon: Info,
      title: t('benefits.information.title'),
      description: t('benefits.information.description'),
      color: 'bg-blue-100 text-blue-800',
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="monedero-electronico"
      aria-labelledby="wallet-title"
      className="overflow-hidden bg-slate-50 px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="mx-auto max-w-7xl">

        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">

          {/* INFORMACIÓN */}

          <div
            className={`transition-all duration-700 ease-out motion-reduce:transform-none motion-reduce:transition-none motion-reduce:opacity-100 ${
              isVisible
                ? 'translate-y-0 opacity-100'
                : 'translate-y-8 opacity-0'
            }`}
          >

            <span className="inline-flex items-center gap-2 rounded-full bg-lime-100 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-900">
              <Wallet className="h-4 w-4" />
              {t('badge')}
            </span>

            <h2
              id="wallet-title"
              className="mt-6 text-3xl font-extrabold leading-tight text-blue-950 sm:text-4xl lg:text-5xl"
            >
              {t('title')}

              <span className="block text-lime-600">
                {t('highlight')}
              </span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-8 text-slate-600">
              {t('description')}
            </p>

            {/* BENEFICIOS */}

            <div className="mt-8 space-y-5">
              {benefits.map((benefit, index) => {
                const Icon = benefit.icon;

                return (
                  <div
                    key={index}
                    className="group flex items-start gap-4"
                  >
                    <div
                      className={`shrink-0 rounded-xl p-3 transition-transform duration-300 group-hover:scale-110 motion-reduce:transform-none ${benefit.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div>
                      <h3 className="font-bold text-blue-950">
                        {benefit.title}
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* LLAMADA A LA ACCIÓN */}

            <div className="mt-10">

              <p className="mb-3 text-lg font-extrabold text-[#122a57]">
                {t('requestTitle')}
              </p>

              <Link
                href="/sucursales"
                className="group inline-flex max-w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:bg-blue-800 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 motion-reduce:transform-none"
              >
                <MapPin className="h-5 w-5 shrink-0" />

                <span>{t('findBranch')}</span>

                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" />
              </Link>

              <p className="mt-3 text-sm text-slate-500">
                {t('requestNote')}
              </p>

            </div>
          </div>

          {/* TARJETA OFICIAL */}

          <div
            className={`relative mx-auto w-full max-w-xl transition-all duration-1000 ease-out motion-reduce:transform-none motion-reduce:transition-none motion-reduce:opacity-100 ${
              isVisible
                ? 'translate-x-0 opacity-100'
                : 'translate-x-10 opacity-0'
            }`}
            style={{
              transitionDelay: isVisible ? '150ms' : '0ms',
            }}
          >

            {/* RESPLANDOR */}

            <div className="pointer-events-none absolute -inset-8 rounded-[3rem] bg-lime-200/40 blur-3xl" />

            <div className="relative">

              {/* IMAGEN */}

              <div className="group relative overflow-hidden rounded-2xl shadow-[0_25px_60px_rgba(7,51,107,0.22)] transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_35px_70px_rgba(7,51,107,0.30)] motion-reduce:transform-none sm:rounded-3xl">

                <Image
                  src="/images/wallet/monedero-electronico.webp"
                  alt={t('card.alt')}
                  width={819}
                  height={456}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="h-auto w-full object-contain"
                />

              </div>

              {/* MENSAJE COMPLEMENTARIO */}

              <div className="relative mx-3 -mt-1 rounded-b-2xl border border-t-0 border-slate-200 bg-white px-5 pb-6 pt-7 text-center shadow-lg sm:mx-6 sm:px-8">

                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-lime-100 text-lime-700">
                  <Gift className="h-5 w-5" />
                </div>

                <h3 className="text-lg font-extrabold text-blue-950">
                  {t('card.title')}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {t('card.description')}
                </p>

              </div>

              {/* CONDICIONES */}

              <p className="mt-5 text-center text-xs leading-5 text-slate-500">
                {t('card.disclaimer')}
              </p>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}