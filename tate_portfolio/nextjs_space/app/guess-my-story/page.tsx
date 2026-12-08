'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatedBackground } from '@/components/animated-background';
import { PageHeader } from '@/components/page-header';
import { gameCards, InlineLink, GameCard } from '@/lib/higher-lower-data';

/**
 * Guess My Story, as one scrolling article. Each section tells part of the
 * story and ends with a number. From the second section on, the number is
 * hidden: the reader guesses whether it is higher or lower than the one
 * before, and the next section only appears once they have answered.
 */

type Phase = 'playing' | 'counting' | 'result' | 'complete';

interface Answer {
  correct: boolean;
  points: number;
}

const COUNT_DURATION = 1800;
const RESULT_PAUSE = 1400;

function calcPoints(a: number, b: number): number {
  const gap = Math.abs(b - a);
  const pct = gap / Math.max(a, b, 1);
  if (pct < 0.05) return 200;
  if (pct < 0.15) return 150;
  if (pct < 0.3) return 125;
  if (pct < 0.5) return 100;
  return 50;
}

const linkClass =
  'underline underline-offset-2 decoration-charcoal/40 hover:decoration-charcoal transition-colors';

function renderLinkedText(text: string, links: InlineLink[] | undefined, answered: boolean) {
  if (!links || links.length === 0) return text;

  const parts: (string | JSX.Element)[] = [];
  let remaining = text;
  let keyIdx = 0;

  const sorted = [...links].sort(
    (a, b) => remaining.indexOf(a.text) - remaining.indexOf(b.text)
  );

  for (const link of sorted) {
    const idx = remaining.indexOf(link.text);
    if (idx === -1) continue;
    if (idx > 0) parts.push(remaining.slice(0, idx));

    // Links that would give the answer away stay plain text until it's revealed.
    const isActive = !link.postAnswer || answered;

    if (!isActive) {
      parts.push(<span key={keyIdx++}>{link.text}</span>);
    } else if (link.url.startsWith('/')) {
      parts.push(
        <Link
          key={keyIdx++}
          href={link.url}
          target={link.newTab ? '_blank' : undefined}
          rel={link.newTab ? 'noopener noreferrer' : undefined}
          className={linkClass}
        >
          {link.text}
        </Link>
      );
    } else {
      parts.push(
        <a key={keyIdx++} href={link.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {link.text}
        </a>
      );
    }

    remaining = remaining.slice(idx + link.text.length);
  }

  if (remaining) parts.push(remaining);
  return <>{parts}</>;
}

const formatNum = (n: number) => n.toLocaleString();

const maxPossible = gameCards
  .slice(0, -1)
  .reduce((sum, card, i) => sum + calcPoints(card.number, gameCards[i + 1].number), 0);

// End-of-game titles, by share of the maximum score so they hold up if sections
// change. With the current 875-point maximum (scores come in steps of 25), that's
// 0–300, 325–550, 575–750 and 775–875.
const ranks = [
  { min: 0.86, title: 'Esteemed Estimator', emoji: '🎓' },
  { min: 0.63, title: 'Powerful Picker', emoji: '💪' },
  { min: 0.35, title: 'Substandard Selecter', emoji: '😬' },
  { min: 0, title: 'Garbage Guesser', emoji: '🗑️' },
];
const rankFor = (score: number) => ranks.find((r) => score >= r.min * maxPossible) ?? ranks[ranks.length - 1];

export default function GuessMyStoryPage() {
  const router = useRouter();
  // The section whose number is being guessed. Section 0's number is a given.
  const [step, setStep] = useState(1);
  const [phase, setPhase] = useState<Phase>('playing');
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [displayNumber, setDisplayNumber] = useState(0);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const score = answers.reduce((sum, a) => sum + a.points, 0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Bring each newly revealed section (or the final score) into view.
  useEffect(() => {
    if (step === 1 && phase === 'playing') return;
    const target = phase === 'complete' ? endRef.current : sectionRefs.current[step];
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step, phase === 'complete']); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGuess = useCallback(
    (guess: 'higher' | 'lower') => {
      if (phase !== 'playing') return;
      const prev = gameCards[step - 1].number;
      const next = gameCards[step].number;
      const correct = (guess === 'higher' && next >= prev) || (guess === 'lower' && next <= prev);
      const points = correct ? calcPoints(prev, next) : 0;

      setPhase('counting');
      const start = performance.now();

      const tick = (now: number) => {
        const progress = Math.min((now - start) / COUNT_DURATION, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayNumber(Math.round(eased * next));

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }

        setAnswers((a) => [...a, { correct, points }]);
        setPhase('result');

        timerRef.current = setTimeout(() => {
          if (step + 1 >= gameCards.length) {
            setPhase('complete');
          } else {
            setStep(step + 1);
            setDisplayNumber(0);
            setPhase('playing');
          }
        }, RESULT_PAUSE);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [phase, step]
  );

  const restart = () => {
    setAnswers([]);
    setStep(1);
    setDisplayNumber(0);
    setPhase('playing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNumberBlock = (card: GameCard, i: number) => {
    const answer = answers[i - 1];
    const isCurrent = i === step && phase !== 'complete';
    const revealed = i === 0 || answer !== undefined;
    const counting = isCurrent && phase === 'counting';
    const answered = revealed || counting;

    return (
      <div
        className="relative mt-6 rounded-2xl px-5 py-6 md:px-8 text-center shadow-sm"
        style={{ backgroundColor: card.color }}
      >
        <p className="font-body font-bold text-base md:text-lg text-charcoal mb-2">
          {renderLinkedText(card.numberPrompt, card.promptLinks, answered)}
        </p>

        <p className="font-pixel text-3xl md:text-5xl text-charcoal">
          {revealed ? formatNum(card.number) : counting ? formatNum(displayNumber) : '?'}
        </p>

        {isCurrent && phase === 'playing' && (
          <div className="mt-5">
            <p className="font-body text-charcoal/80 mb-3">
              Higher or lower than{' '}
              <span className="font-bold text-charcoal">{formatNum(gameCards[i - 1].number)}</span>?
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => handleGuess('higher')}
                className="font-pixel text-sm bg-green-600 text-white px-6 py-3 rounded-full hover:bg-green-700 transition-colors shadow-md"
              >
                Higher
              </button>
              <button
                onClick={() => handleGuess('lower')}
                className="font-pixel text-sm bg-red-500 text-white px-6 py-3 rounded-full hover:bg-red-600 transition-colors shadow-md"
              >
                Lower
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {answer && (
            <motion.p
              className="mt-4 font-pixel text-sm md:text-base text-charcoal"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', damping: 12 }}
            >
              {answer.correct ? `✓ +${answer.points}` : '✗ No points'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const visibleCount = phase === 'complete' ? gameCards.length : step + 1;

  return (
    <main className="min-h-screen relative">
      <AnimatedBackground />

      <div className="relative z-10 p-8 md:p-12 lg:p-16 pb-0 md:pb-0 lg:pb-0">
        <PageHeader title="Guess My Story" backHref="/projects" />
      </div>

      {/* Running score, pinned to the corner while scrolling */}
      <div className="fixed top-4 right-4 md:top-6 md:right-6 z-20 font-pixel text-sm md:text-base text-charcoal bg-white/70 backdrop-blur-sm rounded-full px-4 py-2 shadow-sm">
        {formatNum(score)} pts
      </div>

      <article className="relative z-10 max-w-2xl mx-auto px-5 md:px-8 pt-8 pb-24">
        {/* How to play */}
        <p className="font-body text-lg md:text-xl text-charcoal leading-relaxed">
          Read about me. Every section ends with a number, and you guess whether it’s{' '}
          <span className="font-bold">higher or lower</span> than the one before it. The closer
          the two numbers, the more points you earn.
        </p>

        {gameCards.slice(0, visibleCount).map((card, i) => (
          <motion.section
            key={i}
            ref={(el) => {
              sectionRefs.current[i] = el;
            }}
            className="pt-12 scroll-mt-20"
            initial={i === 0 ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            {card.imageSrc && (
              <div
                className={`${card.imageSmall ? 'w-2/5 mx-auto' : 'w-full aspect-video'} rounded-2xl mb-6 overflow-hidden ${
                  card.imageContain ? 'bg-transparent' : 'bg-white/30 shadow-sm'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.imageSrc}
                  alt=""
                  className={`w-full ${card.imageSmall ? 'h-auto' : 'h-full'} ${
                    card.imageContain ? 'object-contain' : 'object-cover'
                  }`}
                  style={card.imagePosition ? { objectPosition: card.imagePosition } : undefined}
                />
              </div>
            )}

            <div className="space-y-4">
              {card.description.split('\n\n').map((para, p) => (
                <p key={p} className="font-body text-lg md:text-xl text-charcoal leading-relaxed">
                  {renderLinkedText(para, card.descriptionLinks, true)}
                </p>
              ))}
            </div>

            {renderNumberBlock(card, i)}
          </motion.section>
        ))}

        {/* Final score */}
        {phase === 'complete' && (
          <motion.div
            ref={endRef}
            className="mt-16 scroll-mt-20 rounded-3xl bg-white shadow-xl p-8 md:p-10 text-center space-y-5"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 20 }}
          >
            <div className="text-5xl">{rankFor(score).emoji}</div>
            <p className="font-body text-charcoal/70 text-base md:text-lg">Your title:</p>
            <h2 className="font-pixel text-xl md:text-2xl text-charcoal">{rankFor(score).title}</h2>
            <p className="font-body text-charcoal text-lg md:text-xl">
              You scored <span className="font-bold">{formatNum(score)}</span> out of{' '}
              {formatNum(maxPossible)} points
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={() => router.push('/projects')}
                className="font-pixel text-sm bg-charcoal text-white px-8 py-4 rounded-full hover:opacity-80 transition-opacity"
              >
                Exit
              </button>
              <button
                onClick={restart}
                className="font-pixel text-sm border-2 border-charcoal text-charcoal px-8 py-4 rounded-full hover:opacity-70 transition-opacity"
              >
                Play again
              </button>
            </div>
          </motion.div>
        )}
      </article>
    </main>
  );
}
