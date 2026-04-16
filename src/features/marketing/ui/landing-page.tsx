"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { SectionCard } from "@/components/primitives/section-card";
import { StatusBadge } from "@/components/primitives/status-badge";
import { dashboardModules } from "@/features/dashboard/module-registry";
import { siteConfig } from "@/lib/site";
import { themeClasses } from "@/lib/theme";
import { cn } from "@/lib/utils";

import {
  faqItems,
  improvementLoopSteps,
  marketingFeatures,
  marketingStats,
} from "../domain/content";

interface LandingAction {
  href: Route;
  label: string;
}

interface LandingPageProps {
  primaryAction: LandingAction;
  secondaryAction?: LandingAction | undefined;
}

const easeOutExpo = [0.16, 1, 0.3, 1] as const;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: easeOutExpo,
    },
  },
};

function getLiftHoverProps(shouldReduceMotion: boolean, y: number) {
  if (shouldReduceMotion) {
    return {};
  }

  return {
    whileHover: {
      y,
    },
  };
}

function getGlowPulseProps(shouldReduceMotion: boolean) {
  if (shouldReduceMotion) {
    return {};
  }

  return {
    animate: {
      opacity: [0.45, 0.72, 0.45],
      scale: [1, 1.05, 1],
    },
    transition: {
      duration: 6.2,
      repeat: Number.POSITIVE_INFINITY,
      ease: "easeInOut" as const,
    },
  };
}

function getOpacityPulseProps(shouldReduceMotion: boolean) {
  if (shouldReduceMotion) {
    return {};
  }

  return {
    animate: {
      opacity: [0.4, 0.7, 0.4],
    },
    transition: {
      duration: 4.5,
      repeat: Number.POSITIVE_INFINITY,
      ease: "easeInOut" as const,
    },
  };
}

function FAQItem(input: {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="theme-panel-subtle overflow-hidden px-5 py-4">
      <button
        type="button"
        onClick={input.onToggle}
        className="flex w-full items-center justify-between gap-4 text-left"
        aria-expanded={input.isOpen}
      >
        <span className="text-base font-semibold text-ink">{input.question}</span>
        <motion.span
          animate={{ rotate: input.isOpen ? 45 : 0 }}
          transition={{ duration: 0.22, ease: easeOutExpo }}
          className="text-2xl font-light text-accent"
        >
          +
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {input.isOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: easeOutExpo }}
            className="overflow-hidden"
          >
            <p className="pt-4 text-sm leading-7 text-muted">{input.answer}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function LandingHero({
  primaryAction,
  secondaryAction,
}: LandingPageProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <motion.section
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="relative mb-10 overflow-hidden rounded-[2.25rem] border border-border/55 bg-panel-strong/82 px-6 py-8 shadow-glow backdrop-blur-xl md:px-10 md:py-12"
    >
      <div className="absolute inset-0 bg-hero-grid opacity-80" />
      <motion.div
        aria-hidden
        className="absolute right-[-7rem] top-[-8rem] h-[22rem] w-[22rem] rounded-full bg-accent/16 blur-[110px]"
        {...getGlowPulseProps(shouldReduceMotion)}
      />

      <div className="relative grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
        <div className="space-y-6">
          <motion.p variants={itemVariants} className={themeClasses.eyebrow}>
            VALORANT analytics and planning workspace
          </motion.p>
          <motion.div variants={itemVariants} className="space-y-4">
            <h1 className="max-w-4xl font-display text-5xl font-semibold uppercase leading-[0.92] tracking-[0.06em] text-ink md:text-6xl xl:text-7xl">
              {siteConfig.name}
              <br />
              <span className="text-glow text-accent">
                Review smarter.
              </span>
              <br />
              Improve faster. Win with purpose.
            </h1>
            <p className="max-w-2xl text-base leading-8 text-muted md:text-lg">
              {siteConfig.description}
            </p>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="flex flex-wrap items-center gap-3"
          >
            <Link href={primaryAction.href} className={themeClasses.buttonPrimary}>
              {primaryAction.label}
            </Link>
            {secondaryAction ? (
              <Link
                href={secondaryAction.href}
                className={themeClasses.buttonSecondary}
              >
                {secondaryAction.label}
              </Link>
            ) : null}
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="grid gap-3 sm:grid-cols-3"
          >
            {marketingStats.map((stat) => (
              <motion.div
                key={stat.label}
                {...getLiftHoverProps(shouldReduceMotion, -4)}
                className={`${themeClasses.statTile} px-4 py-4`}
              >
                <p className="font-display text-3xl font-semibold text-accent">
                  {stat.value}
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <motion.div variants={itemVariants} className="relative">
          <div className="theme-panel relative overflow-hidden px-5 py-5 md:px-6 md:py-6">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/70 to-transparent" />
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className={themeClasses.eyebrow}>Premium control surface</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
                  Built for players who want signal, structure, and repeatable progress
                </h2>
              </div>
              <StatusBadge status="ready">Beta ready</StatusBadge>
            </div>

            <div className="mt-6 grid gap-4">
              <div className="theme-panel-subtle px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className={themeClasses.eyebrow}>Now tracking</p>
                    <p className="mt-2 text-lg font-semibold text-ink">
                      Match review, weekly plans, and team coordination
                    </p>
                  </div>
                  <div className="h-12 w-12 rounded-full border border-accent/40 bg-accent/12 shadow-glow" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {dashboardModules.slice(0, 4).map((module) => (
                  <motion.div
                    key={module.slug}
                    {...getLiftHoverProps(shouldReduceMotion, -6)}
                    className={`${themeClasses.panelSubtle} ${themeClasses.cardHover} px-4 py-4`}
                  >
                    <p className={themeClasses.eyebrow}>{module.status}</p>
                    <p className="mt-2 text-lg font-semibold text-ink">
                      {module.title}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {module.summary}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}

export function LandingPage({
  primaryAction,
  secondaryAction,
}: LandingPageProps) {
  const [openQuestion, setOpenQuestion] = useState<string>(
    faqItems[0]?.question ?? "",
  );
  const shouldReduceMotion = useReducedMotion() ?? false;

  return (
    <AppShell
      title={siteConfig.name}
      description={siteConfig.description}
      eyebrow="Marketing"
      hero={
        <LandingHero
          primaryAction={primaryAction}
          secondaryAction={secondaryAction}
        />
      }
    >
      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={containerVariants}
        className="space-y-8"
      >
        <motion.div variants={itemVariants} className="max-w-3xl space-y-3">
          <p className={themeClasses.eyebrow}>Why it feels different</p>
          <h2 className="font-display text-4xl font-semibold uppercase tracking-[0.06em] text-ink md:text-5xl">
            One disciplined workspace for the full VALORANT improvement loop
          </h2>
          <p className="text-base leading-7 text-muted">
            Clutchgrid keeps match review, deterministic insights, weekly training plans,
            team discovery, VOD review, tournaments, and comp planning anchored to
            the same player context.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          className="grid gap-5 lg:grid-cols-2"
        >
          {marketingFeatures.map((feature) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              {...getLiftHoverProps(shouldReduceMotion, -8)}
            >
              <SectionCard
                title={feature.title}
                eyebrow={feature.eyebrow}
                description={feature.description}
                className={cn(themeClasses.cardHover, "h-full overflow-hidden")}
              >
                <ul className="space-y-3">
                  {feature.points.map((point) => (
                    <li
                      key={point}
                      className="rounded-2xl border border-border/45 bg-panel-muted/78 px-4 py-4 text-sm leading-6 text-muted"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </SectionCard>
            </motion.div>
          ))}
        </motion.div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={containerVariants}
        className="mt-16"
      >
        <motion.div variants={itemVariants} className="mb-8 max-w-3xl space-y-3">
          <p className={themeClasses.eyebrow}>Product paths</p>
          <h2 className="font-display text-4xl font-semibold uppercase tracking-[0.06em] text-ink md:text-5xl">
            Built to turn review into a repeatable improvement loop
          </h2>
          <p className="text-base leading-7 text-muted">
            There’s no pricing filler here. The page stays focused on the actual
            player workflow: review the sample, choose the objective, and carry that
            context into the rest of the product.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          className="grid gap-5 xl:grid-cols-3"
        >
          {improvementLoopSteps.map((step, index) => (
            <motion.div
              key={step.title}
              variants={itemVariants}
              {...getLiftHoverProps(shouldReduceMotion, -10)}
              className={cn(
                index === 1 ? "theme-panel-strong" : "theme-panel",
                "relative overflow-hidden px-6 py-6",
              )}
            >
              {index === 1 ? (
                <motion.div
                  aria-hidden
                  className="absolute right-0 top-0 h-28 w-28 rounded-full bg-accent/20 blur-[72px]"
                  {...getOpacityPulseProps(shouldReduceMotion)}
                />
              ) : null}
              <div className="relative">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className={themeClasses.eyebrow}>{step.eyebrow}</p>
                    <p className="mt-3 text-sm leading-6 text-muted">
                      {step.description}
                    </p>
                  </div>
                  {index === 1 ? (
                    <StatusBadge status="ready">Flagship</StatusBadge>
                  ) : null}
                </div>

                <h3 className="mt-8 font-display text-3xl font-semibold uppercase tracking-[0.05em] text-ink">
                  {step.title}
                </h3>

                <ul className="mt-8 space-y-3">
                  {step.points.map((point) => (
                    <li
                      key={point}
                      className="rounded-2xl border border-border/45 bg-panel-muted/76 px-4 py-4 text-sm leading-6 text-muted"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={containerVariants}
        className="mt-16 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]"
      >
        <motion.div variants={itemVariants} className="space-y-3">
          <p className={themeClasses.eyebrow}>FAQ</p>
          <h2 className="font-display text-4xl font-semibold uppercase tracking-[0.06em] text-ink md:text-5xl">
            Clear guardrails. Stronger reasons to care.
          </h2>
          <p className="max-w-2xl text-base leading-7 text-muted">
            Clutchgrid stays ambitious without getting sloppy: grounded recommendations,
            deliberate guardrails, and no live-match shortcuts.
          </p>
        </motion.div>

        <motion.div variants={containerVariants} className="space-y-3">
          {faqItems.map((item) => (
            <motion.div key={item.question} variants={itemVariants}>
              <FAQItem
                question={item.question}
                answer={item.answer}
                isOpen={openQuestion === item.question}
                onToggle={() =>
                  setOpenQuestion((current) =>
                    current === item.question ? "" : item.question,
                  )
                }
              />
            </motion.div>
          ))}
        </motion.div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.8, ease: easeOutExpo }}
        className="mt-16"
      >
        <div className="theme-panel-strong relative overflow-hidden px-6 py-8 md:px-10 md:py-10">
          <div className="absolute inset-0 bg-hero-grid opacity-70" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-4">
              <p className={themeClasses.eyebrow}>Final CTA</p>
              <h2 className="font-display text-4xl font-semibold uppercase tracking-[0.06em] text-ink md:text-5xl">
                Build a sharper VALORANT practice system with every review, plan, and queue decision connected
              </h2>
              <p className="text-base leading-7 text-muted">
                Start with your match history, surface the real weak points, and turn
                them into focused weekly work inside Clutchgrid.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href={primaryAction.href} className={themeClasses.buttonPrimary}>
                {primaryAction.label}
              </Link>
              {secondaryAction ? (
                <Link
                  href={secondaryAction.href}
                  className={themeClasses.buttonSecondary}
                >
                  {secondaryAction.label}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </motion.section>
    </AppShell>
  );
}
