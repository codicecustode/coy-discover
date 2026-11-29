import React from 'react';
import { useEffect, useRef, useState } from 'react';

function Heart({ fill = false }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M20.4 4.8a5.3 5.3 0 0 0-7.5 0L12 5.7l-.9-.9a5.3 5.3 0 0 0-7.5 7.5L12 21l8.4-8.7a5.3 5.3 0 0 0 0-7.5Z" />
    </svg>
  );
}

function MatchDialog({ person, finish }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={() => finish(false)}
      aria-labelledby="match-heading"
    >
      <img className="avatar" src={person.photo} alt="" />
      <h2 id="match-heading">It’s a match!</h2>
      <p>You and {person.name} liked each other.</p>
      <button className="like" onClick={() => finish(false)}>
        Keep discovering
      </button>
      <button className="secondary" onClick={() => finish(true)}>
        View matches
      </button>
    </dialog>
  );
}

export default function Discover() {
  const [tab, setTab] = useState('Discover');
  const [deck, setDeck] = useState(null);
  const [matches, setMatches] = useState([]);
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);
  const [exit, setExit] = useState('');
  const [feedback, setFeedback] = useState('');
  const gesture = useRef(null);
  const lock = useRef(false);

  async function reload() {
    setError('');
    try {
      const results = await Promise.all(
        ['/feed', '/matches'].map(async (url) => {
          const r = await fetch(url, { cache: 'no-store' });
          if (!r.ok) throw Error();
          return r.json();
        }),
      );
      setDeck(results[0]);
      setMatches(results[1]);
    } catch {
      setError('Couldn’t load profiles. Please try again.');
    }
  }
  useEffect(() => {
    reload();
  }, []);
  const person = deck?.[0];

  async function swipe(choice) {
    if (!person || lock.current || match) return;
    lock.current = true;
    setBusy(true);
    setExit(choice);
    setError('');
    try {
      const [r] = await Promise.all([
        fetch('/swipe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId: person.id, choice }),
        }),
        new Promise((resolve) => setTimeout(resolve, 230)),
      ]);
      if (r.status === 409) {
        await reload();
        return;
      }
      if (!r.ok) throw Error();
      const result = await r.json();
      setDeck((current) => current.filter((p) => p.id !== person.id));
      setFeedback(
        choice === 'like' ? 'Liked ' + person.name : 'Passed on ' + person.name,
      );
      if (result.createdMatch) {
        setMatches((current) => [person, ...current]);
        setMatch(person);
      } else {
        const list = await fetch('/matches', { cache: 'no-store' });
        if (list.ok) setMatches(await list.json());
      }
    } catch {
      setError('Couldn’t confirm your swipe. Refresh the feed to check.');
    } finally {
      lock.current = false;
      setBusy(false);
      setExit('');
      setOffset(0);
    }
  }

  function release(event, cancel = false) {
    if (gesture.current?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.current.x,
      dy = event.clientY - gesture.current.y;
    gesture.current = null;
    setOffset(0);
    if (!cancel && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy))
      swipe(dx > 0 ? 'like' : 'pass');
  }
  return (
    <>
      <header>
        <div className="bar">
          <span className="brand">
            coy<span>✳</span>
          </span>
          <nav aria-label="Main navigation">
            {['Home', 'Discover', 'Matches'].map((t) => (
              <button
                key={t}
                aria-current={tab === t ? 'page' : undefined}
                disabled={busy}
                onClick={() => {
                  setTab(t);
                  if (t === 'Matches') reload();
                }}
              >
                {t}
                {t === 'Matches' && matches.length > 0 && (
                  <small>{matches.length}</small>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>
      {tab !== 'Home' && (
        <main>
          <section className="intro">
            <span className="eyebrow">
              <i />
              {tab === 'Discover' ? 'THE DISCOVERY DECK' : 'MUTUAL CONNECTIONS'}
            </span>
            <h1>
              {tab === 'Discover' ? (
                <>
                  Discover<span>.</span>
                </>
              ) : (
                <>
                  Matches<span>.</span>
                </>
              )}
            </h1>
            <p>
              {tab === 'Discover'
                ? 'Meet someone new, one profile at a time.'
                : 'The people who liked you back.'}
            </p>
            {tab === 'Discover' && (
              <div className="privacy">
                <Heart />
                Your likes stay private until it’s mutual.
              </div>
            )}
          </section>
          <section className="stage" aria-label={tab}>
            {error && (
              <div role="alert" className="notice">
                {error} <button onClick={reload}>Refresh feed</button>
              </div>
            )}
            {tab === 'Discover' &&
              (!deck ? (
                <p role="status">Loading profiles…</p>
              ) : person ? (
                <>
                  <div className="stack">
                    <article
                      key={person.id}
                      className={'card ' + exit}
                      style={
                        offset
                          ? {
                              transform:
                                'translateX(' +
                                offset +
                                'px) rotate(' +
                                offset / 15 +
                                'deg)',
                            }
                          : undefined
                      }
                      onPointerDown={(e) => {
                        if (busy || !e.isPrimary || e.button !== 0) return;
                        gesture.current = {
                          id: e.pointerId,
                          x: e.clientX,
                          y: e.clientY,
                        };
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }}
                      onPointerMove={(e) => {
                        if (gesture.current?.id === e.pointerId)
                          setOffset(e.clientX - gesture.current.x);
                      }}
                      onPointerUp={(e) => release(e)}
                      onPointerCancel={(e) => release(e, true)}
                    >
                      <div className={'poster tone' + (person.id % 3)}>
                        <span className="postmark" aria-hidden="true">
                          coy / discover
                        </span>
                        <img
                          draggable="false"
                          className="portrait"
                          src={person.photo}
                          alt={'Portrait of ' + person.name}
                        />
                        <span className="star" aria-hidden="true">
                          ✳
                        </span>
                        {(exit || Math.abs(offset) > 30) && (
                          <strong className="stamp">
                            {(exit ? exit === 'like' : offset > 0) ? 'Like' : 'Pass'}
                          </strong>
                        )}
                      </div>
                      <div className="details">
                        <h2>
                          {person.name}
                          <span>, {person.age}</span>
                        </h2>
                        <div className="city">⌖ &nbsp;{person.city}</div>
                        <p>{person.bio}</p>
                        <div className="tags">
                          {person.interests.map((i) => (
                            <span key={i}>{i}</span>
                          ))}
                        </div>
                      </div>
                    </article>
                  </div>
                  <div className="actions">
                    <button
                      disabled={busy}
                      className="pass"
                      onClick={() => swipe('pass')}
                    >
                      <b aria-hidden="true">×</b>Pass
                    </button>
                    <button
                      disabled={busy}
                      className="like"
                      onClick={() => swipe('like')}
                    >
                      <Heart />
                      Like
                    </button>
                  </div>
                </>
              ) : (
                <div className="empty">
                  <span aria-hidden="true">✳</span>
                  <h2>You’re all caught up.</h2>
                  <p>You’ve seen every profile in this deck.</p>
                  <button className="like" onClick={() => setTab('Matches')}>
                    View matches
                  </button>
                </div>
              ))}
            {tab === 'Matches' &&
              (!deck ? (
                <p role="status">Loading matches…</p>
              ) : matches.length ? (
                <ul>
                  {matches.map((p) => (
                    <li key={p.id}>
                      <img src={p.photo} alt="" />
                      <div>
                        <strong>
                          {p.name}, {p.age}
                        </strong>
                        <p>{p.city}</p>
                      </div>
                      <Heart fill />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty">
                  <Heart />
                  <h2>No matches yet.</h2>
                  <p>When someone you like also likes you, you’ll see them here.</p>
                  <button className="like" onClick={() => setTab('Discover')}>
                    Explore profiles
                  </button>
                </div>
              ))}
          </section>
        </main>
      )}
      <span className="sr" role="status">
        {feedback}
      </span>
      {match && (
        <MatchDialog
          person={match}
          finish={(view) => {
            setMatch(null);
            if (view) setTab('Matches');
          }}
        />
      )}
    </>
  );
}
