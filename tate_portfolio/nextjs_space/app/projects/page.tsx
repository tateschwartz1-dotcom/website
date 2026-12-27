'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedBackground } from '@/components/animated-background';
import { PageHeader } from '@/components/page-header';
import { projects, Project } from '@/lib/projects';

const notebookImages = [
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_1.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_2.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_3.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_4.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_5.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_6.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_7.jpg',
  '/projects/1775704444541-2fbacafc-92e5-43f4-b670-4cf6e5be38ad_9.jpg',
];

// How far each project tucks up under the one above it, in px.
const stackOffset: Record<string, number> = {
  'guess-my-story': 0,
  'youtube-channel': -24,
  'johnbox-games': -42,
  classified: -52,
  'card-back': -44,
  'miel-wearline': -30,
  'el-summer-games': -30,
  'book-cover': -35,
  'the-process': -12,
};

// Which project sits on top where two overlap. An expanded one goes above them all.
const stackOrder: Record<string, number> = {
  'guess-my-story': 8,
  'youtube-channel': 8,
  'johnbox-games': 7,
  classified: 9,
  'card-back': 5,
  'miel-wearline': 4,
  'el-summer-games': 3,
  'book-cover': 8,
  'the-process': 10,
};

const expandedBoxTopGap: Record<string, string> = {
  'youtube-channel': 'mt-0',
  'johnbox-games': '-mt-6',
  classified: '-mt-6',
  'card-back': '-mt-6',
  'guess-my-story': 'mt-0',
  'miel-wearline': 'mt-2',
  'el-summer-games': '-mt-8',
  'book-cover': '-mt-2',
  'the-process': '-mt-5',
};

const expandedBoxBottomGap: Record<string, string> = {
  'guess-my-story': 'mb-12',
  'youtube-channel': 'mb-12',
  'johnbox-games': 'mb-20',
  classified: 'mb-16',
  'card-back': 'mb-20',
  'miel-wearline': 'mb-8',
  'el-summer-games': 'mb-20',
  'book-cover': 'mb-10',
};

function renderExpandedContent(project: Project, onImageClick?: (index: number) => void) {
  if (project.id === 'guess-my-story') {
    return (
      <div className="font-pixel text-sm text-charcoal/90 leading-loose">
        <p>
          Learn all about me by playing a quick game. Click{' '}
          <a
            href="/guess-my-story"
            className="underline underline-offset-4 hover:opacity-70 transition-opacity"
          >
            here
          </a>
          .
        </p>
      </div>
    );
  }

  if (project.id === 'classified') {
    return (
      <div className="font-pixel text-sm text-charcoal/90 leading-loose">
        <p className="mb-4">
          I&apos;m working on some new exciting projects now. I can&apos;t share the details… but here are some sneak peaks.
        </p>
        <p className="mb-2">
          <a href="https://www.mascotgo.com/" target="_blank" rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-70 transition-opacity">
            MascotGO
          </a>: How do you get someone to stay on your app?
        </p>
        <p className="mb-4">
          <a href="https://www.cco.purdue.edu/" target="_blank" rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-70 transition-opacity">
            Purdue Center for Career Opportunities
          </a>: How do you get 10,000 new freshmen to learn about their resources?
        </p>
        <p>
          (To see more of my serious business, such as my work experience, check out my{' '}
          <a href="https://www.linkedin.com/in/tateschwartz" target="_blank" rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-70 transition-opacity">
            LinkedIn
          </a>.)
        </p>
      </div>
    );
  }

  if (project.id === 'el-summer-games') {
    return (
      <div className="font-pixel text-sm text-charcoal/90 leading-loose">
        <p className="mb-4">
          I hosted a month-long online competition where people would compete in unusual games for points. With over 50 players, it was a great success and very entertaining to judge.
        </p>
        <p>
          A link to the Instagram account is{' '}
          <a href="https://www.instagram.com/el.summer.games?igsh=MXRmbDFvNDY4MzRzYg==" target="_blank" rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-70 transition-opacity">
            here
          </a>. Note: After the competition, I passed the account on to someone else. I had nothing to do with the more recent Volume II.
        </p>
      </div>
    );
  }

  if (project.id === 'the-process') {
    return (
      <div className="font-pixel text-sm text-charcoal/90 leading-loose">
        <p className="mb-6">{project.description}</p>
        <div className="grid grid-cols-2 gap-3">
          {notebookImages.map((src, i) => (
            <button
              key={i}
              onClick={() => onImageClick?.(i)}
              className="rounded-xl overflow-hidden aspect-[3/4] cursor-pointer hover:opacity-90 transition-opacity"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Notebook page ${i + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (project.id === 'recruit-poster') {
    return (
      <div className="font-pixel text-sm text-charcoal/90 leading-loose">
        <p className="mb-4">{project.description}</p>
        <ul className="space-y-1">
          {project.bulletList?.map((item, index) => (
            <li key={index} className="flex">
              <span className="mr-3 flex-shrink-0">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <p className="font-pixel text-sm text-charcoal/90 leading-loose whitespace-pre-line">
      {project.description}
      {project.link && project.linkText && (
        <a
          href={project.link}
          target={project.link.startsWith('/') ? '_self' : '_blank'}
          rel={project.link.startsWith('/') ? undefined : 'noopener noreferrer'}
          download={project.link.endsWith('.pdf') ? true : undefined}
          className="underline underline-offset-4 hover:opacity-70 transition-opacity"
        >
          {project.linkText}
        </a>
      )}
      {project.link && project.linkText && '.'}
    </p>
  );
}

export default function ProjectsPage() {
  // Guess My Story starts open so visitors see the game first.
  const [expandedIds, setExpandedIds] = useState<string[]>(['guess-my-story']);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const toggle = (id: string) => {
    setExpandedIds(prev => prev.includes(id) ? prev.filter(expandedId => expandedId !== id) : [...prev, id]);
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setLightboxIndex(i => i !== null ? Math.min(i + 1, notebookImages.length - 1) : null);
      if (e.key === 'ArrowLeft') setLightboxIndex(i => i !== null ? Math.max(i - 1, 0) : null);
      if (e.key === 'Escape') setLightboxIndex(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex]);

  const gameItem = {
    id: 'guess-my-story',
    title: 'Guess My Story',
    image: '/projects/guessmystory.png',
    rotation: -4,
    scale: 1,
    isGame: false,
  };

  const projectOrder = ['youtube-channel', 'johnbox-games', 'classified', 'card-back', 'miel-wearline', 'el-summer-games', 'book-cover', 'the-process'];
  const orderedProjects = projectOrder
    .map(id => projects.find(p => p.id === id))
    .filter(Boolean)
    .map(p => ({ ...p!, isGame: false }));

  const allItems = [gameItem, ...orderedProjects];
  const expandableIds = allItems.filter(item => !item.isGame).map(item => item.id);
  const allExpanded = expandedIds.length === expandableIds.length;
  const expandButtonLabel = allExpanded ? 'Collapse all' : 'Expand all';
  const toggleAll = () => setExpandedIds(allExpanded ? [] : expandableIds);

  return (
    <main className="relative min-h-screen">
      <AnimatedBackground />

      <div className="relative z-10 p-6 md:p-10 lg:p-12 pb-20">
        <PageHeader title="Projects" />

        <div className="flex flex-col items-center mt-10">
          <button
            onClick={toggleAll}
            className="mb-6 font-pixel text-sm md:text-base text-charcoal border-2 border-charcoal px-4 py-2 bg-white/70 hover:bg-charcoal hover:text-white transition-colors"
          >
            {expandButtonLabel}
          </button>

          {allItems.map((item) => (
            <div
              key={item.id}
              className="relative w-full max-w-xs"
              style={{
                marginTop: stackOffset[item.id] ?? -30,
                zIndex: expandedIds.includes(item.id) ? 100 : stackOrder[item.id] ?? 1,
              }}
            >
              {/* Image — rotated */}
              {item.isGame ? (
                <Link
                  href="/guess-my-story"
                  className="relative block h-44 w-full group"
                  style={{ transform: `rotate(${item.rotation}deg) scale(${item.scale || 1})` }}
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-contain drop-shadow-md group-hover:drop-shadow-xl transition-all duration-200"
                    sizes="320px"
                  />
                </Link>
              ) : (
                <button
                  onClick={() => toggle(item.id)}
                  className={`relative block w-full group cursor-pointer ${item.id === 'guess-my-story' || item.id === 'the-process' ? 'h-32' : 'h-44'}`}
                  style={{ transform: `rotate(${item.rotation}deg) scale(${item.scale || 1})` }}
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-contain drop-shadow-md group-hover:drop-shadow-xl transition-all duration-200"
                    sizes="320px"
                  />
                </button>
              )}

              {/* Description — not rotated, expands in flow */}
              {!item.isGame && (
                // initial={false}: boxes open on page load (Guess My Story) appear already
                // expanded; the animation only plays when someone toggles a box.
                <AnimatePresence initial={false}>
                  {expandedIds.includes(item.id) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className={item.id === 'johnbox-games' || item.id === 'classified' || item.id === 'card-back' || item.id === 'el-summer-games' || item.id === 'book-cover' || item.id === 'the-process' ? 'overflow-visible' : 'overflow-hidden'}
                    >
                      <div
                        className={`bg-white rounded-2xl p-6 ${expandedBoxTopGap[item.id] || 'mt-3'} ${expandedBoxBottomGap[item.id] || 'mb-2'}`}
                      >
                        <h2 className="font-serif text-2xl md:text-3xl text-charcoal mb-3 font-semibold">
                          {item.title}
                        </h2>
                        {renderExpandedContent(item as Project, setLightboxIndex)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <button
            onClick={toggleAll}
            className="font-pixel text-sm md:text-base text-charcoal border-2 border-charcoal px-4 py-2 bg-white/70 hover:bg-charcoal hover:text-white transition-colors"
          >
            {expandButtonLabel}
          </button>
        </div>
      </div>
      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-charcoal/80 backdrop-blur-sm" onClick={() => setLightboxIndex(null)} />
            <button
              onClick={() => setLightboxIndex(i => i !== null ? Math.max(i - 1, 0) : null)}
              disabled={lightboxIndex === 0}
              className="relative z-10 font-pixel text-2xl text-white px-4 py-2 disabled:opacity-20 hover:opacity-60 transition-opacity"
            >←</button>
            <motion.div
              key={lightboxIndex}
              className="relative z-10 max-h-[80vh] max-w-[80vw]"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 20 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={notebookImages[lightboxIndex]}
                alt={`Notebook page ${lightboxIndex + 1}`}
                className="max-h-[80vh] max-w-[80vw] rounded-2xl object-contain shadow-2xl"
              />
            </motion.div>
            <button
              onClick={() => setLightboxIndex(i => i !== null ? Math.min(i + 1, notebookImages.length - 1) : null)}
              disabled={lightboxIndex === notebookImages.length - 1}
              className="relative z-10 font-pixel text-2xl text-white px-4 py-2 disabled:opacity-20 hover:opacity-60 transition-opacity"
            >→</button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
