import React, {useEffect, useState} from 'react';
import Layout from '@theme/Layout';

import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  reload,
  getIdTokenResult,
} from 'firebase/auth';

import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

import {auth, db, configured} from '../lib/pactFirebase';
import {LEVELS, OFFICIAL_URL} from '../lib/requirements';
import styles from './portal.module.css';
import MemberRoster from '../components/MemberRoster';
import {TrainingVerification, TrainingReview} from '../components/TrainingVerification';
import AccountApprovals from '../components/AccountApprovals';


// ======================================================
// UTILITIES
// ======================================================

function errorMessage(error) {
  return error?.message || 'An unexpected error occurred.';
}

function diagnosticMessage(label, error) {
  console.error(`PACT ${label}:`, error);
  return `${label}: ${errorMessage(error)}`;
}

// ======================================================
// MAIN MEMBER PORTAL
// ======================================================

export default function Portal() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [message, setMessage] = useState('');
  const [diagnostics, setDiagnostics] = useState([]);

  const [memberId, setMemberId] = useState(null);
  const [member, setMember] = useState(null);
  const [role, setRole] = useState('member');

  const [tab, setTab] = useState('training');

  const [claims, setClaims] = useState([]);
  const [approvals, setApprovals] = useState([]);

  function reportError(label, error) {
    const result = diagnosticMessage(label, error);

    setMessage(result);

    setDiagnostics(previous => [
      ...previous,
      result,
    ]);
  }

  // ====================================================
  // FIREBASE AUTHENTICATION
  // ====================================================

  useEffect(() => {
    if (!auth || !db) {
      setLoading(false);
      return;
    }

    let active = true;

    const unsubscribe = onAuthStateChanged(
      auth,
      async currentUser => {
        if (!active) return;

        setUser(currentUser);
        setLoading(true);

        setMember(null);
        setMemberId(null);
        setRole('member');

        setClaims([]);
        setApprovals([]);
        setDiagnostics([]);
        setMessage('');

        if (!currentUser) {
          setLoading(false);
          return;
        }

        // ----------------------------------------------
        // CHECK EMAIL VERIFICATION AND AUTH TOKEN
        // ----------------------------------------------

        try {
          await reload(currentUser);

          const token = await getIdTokenResult(
            currentUser,
            true
          );

          if (!active) return;

          console.log('PACT AUTHENTICATION:', {
            uid: currentUser.uid,
            emailVerified: currentUser.emailVerified,
            tokenEmailVerified:
              token.claims.email_verified,
            projectId: db.app.options.projectId,
          });

          if (!currentUser.emailVerified) {
            setUser({...currentUser, emailVerified: false});
            setLoading(false);
            return;
          }

          setUser(currentUser);

        } catch (error) {
          if (active) {
            reportError('Authentication', error);
            setLoading(false);
          }
          return;
        }

        // ----------------------------------------------
        // CHECK ADMINISTRATOR RECORD
        // ----------------------------------------------

        try {
          const adminRecord = await getDoc(
            doc(
              db,
              'adminUsers',
              currentUser.uid
            )
          );

          if (!active) return;

          console.log(
            'PACT ADMIN RECORD EXISTS:',
            adminRecord.exists()
          );

          if (
            adminRecord.exists() &&
            adminRecord.data().active === true
          ) {
            const assignedRole =
              adminRecord.data().role || 'member';

            setRole(assignedRole);

            console.log(
              'PACT ASSIGNED ROLE:',
              assignedRole
            );
          }

        } catch (error) {
          if (active) {
            reportError('Admin users', error);
          }
        }

        // ----------------------------------------------
        // CHECK MEMBER ACCOUNT LINK
        // ----------------------------------------------

        try {
          const link = await getDoc(
            doc(
              db,
              'accountLinks',
              currentUser.uid
            )
          );

          if (!active) return;

          console.log(
            'PACT ACCOUNT LINK EXISTS:',
            link.exists()
          );

          if (link.exists()) {
            const id = link.data().memberId;

            if (!id) {
              throw new Error(
                'Account link is missing memberId.'
              );
            }

            const profile = await getDoc(
              doc(db, 'members', id)
            );

            if (!active) return;

            if (profile.exists()) {
              setMemberId(id);
              setMember(profile.data());

              console.log(
                'PACT MEMBER PROFILE LOADED'
              );
            } else {
              setMessage(
                'Account link exists, but the membership profile was not found.'
              );
            }
          } else {
            console.log(
              'No account link yet. Profile claim is required.'
            );
          }

        } catch (error) {
          if (active) {
            reportError('Account links', error);
          }
        }

        if (active) {
          setLoading(false);
        }
      },
      error => {
        if (active) {
          reportError('Authentication listener', error);
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // ====================================================
  // MEMBER PARTICIPATION RECORDS
  // ====================================================

  useEffect(() => {
    if (!db || !memberId) return;

    const attendanceQuery = query(
      collection(db, 'participationClaims'),
      where('memberId', '==', memberId)
    );

    return onSnapshot(
      attendanceQuery,
      snapshot => {
        setClaims(
          snapshot.docs.map(item => ({
            id: item.id,
            ...item.data(),
          }))
        );
      },
      error => {
        reportError(
          'Participation claims',
          error
        );
      }
    );
  }, [memberId]);

  // ====================================================
  // LEADERSHIP APPROVAL QUEUE
  // ====================================================

  useEffect(() => {
    if (
      !db ||
      !['admin', 'leader'].includes(role)
    ) {
      return;
    }

    const pendingQuery = query(
      collection(db, 'participationClaims'),
      where('status', '==', 'pending')
    );

    return onSnapshot(
      pendingQuery,
      snapshot => {
        setApprovals(
          snapshot.docs.map(item => ({
            id: item.id,
            ...item.data(),
          }))
        );
      },
      error => {
        reportError(
          'Leadership approval queue',
          error
        );
      }
    );
  }, [role]);

  // ====================================================
  // LOGIN AND REGISTRATION
  // ====================================================


  // ====================================================
  // PASSWORD RESET
  // ====================================================

  async function handlePasswordReset() {
    setMessage('');

    const resetEmail = email.trim();

    if (!resetEmail) {
      setMessage(
        'Please enter your email address above, then click Forgot Password.'
      );
      return;
    }

    try {
      await sendPasswordResetEmail(auth, resetEmail);

      setMessage(
        'If an account exists for this email address, a password reset email has been sent. Check your inbox and spam folder.'
      );

    } catch (error) {
      console.error('PACT PASSWORD RESET ERROR:', error);

      setMessage(
        'Unable to request password reset: ' +
        errorMessage(error)
      );
    }
  }

  async function handleAuth(event) {
    event.preventDefault();

    setMessage('');

    try {
      if (authMode === 'register') {
        const result =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

        await sendEmailVerification(
          result.user
        );

        setMessage(
          'Account created. Check your email for a verification link.'
        );

      } else {
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
      }

    } catch (error) {
      reportError('Sign in', error);
    }
  }

  // ====================================================
  // FIREBASE NOT CONFIGURED
  // ====================================================

  if (!configured) {
    return (
      <Layout title="Member Portal">
        <main className={styles.wrap}>
          <h1>PACT Member Portal</h1>

          <div className={styles.panel}>
            <h2>Firebase Configuration Required</h2>

            <p>
              Configure Firebase in
              src/lib/pactFirebase.js before continuing.
            </p>
          </div>
        </main>
      </Layout>
    );
  }

  // ====================================================
  // LOADING SCREEN
  // ====================================================

  if (loading) {
    return (
      <Layout title="Member Portal">
        <main className={styles.wrap}>
          <h1>PACT Member Portal</h1>
          <p>Loading your account...</p>
        </main>
      </Layout>
    );
  }

  // ====================================================
  // SIGN-IN SCREEN
  // ====================================================

  if (!user) {
    return (
      <Layout title="Member Portal">
        <main className={styles.wrap}>
          <h1>PACT Member Portal</h1>

          <section className={styles.panel}>
            <h2>
              {authMode === 'login'
                ? 'Member Sign In'
                : 'Create an Account'}
            </h2>

            <form
              onSubmit={handleAuth}
              className={styles.stack}
            >
              <label>
                Email Address

                <input
                  type="email"
                  required
                  value={email}
                  onChange={event =>
                    setEmail(event.target.value)
                  }
                />
              </label>

              <label>
                Password

                <input
                  type="password"
                  minLength="8"
                  required
                  value={password}
                  onChange={event =>
                    setPassword(event.target.value)
                  }
                />
              </label>


<button
  type="submit"
  className={styles.primary}
>
  {authMode === 'login'
    ? 'Sign In'
    : 'Create Account'}
</button>

{authMode === 'login' && (
  <button
    type="button"
    className={styles.linkButton}
    onClick={handlePasswordReset}
  >
    Forgot Password?
  </button>
)}

            </form>

            <button
              className={styles.linkButton}
              onClick={() =>
                setAuthMode(
                  authMode === 'login'
                    ? 'register'
                    : 'login'
                )
              }
            >
              {authMode === 'login'
                ? 'Need an account? Register'
                : 'Already registered? Sign in'}
            </button>

            {message && (
              <p role="status">{message}</p>
            )}
          </section>
        </main>
      </Layout>
    );
  }

  // ====================================================
  // EMAIL VERIFICATION
  // ====================================================

  if (!user.emailVerified) {
    return (
      <Layout title="Verify Email">
        <main className={styles.wrap}>
          <h1>Verify Your Email</h1>

          <section className={styles.panel}>
            <p>
              Please verify your email address before
              accessing the PACT Member Portal.
            </p>

            <button
              onClick={async () => {
                try {
                  await sendEmailVerification(
                    auth.currentUser
                  );

                  setMessage(
                    'Verification email sent.'
                  );
                } catch (error) {
                  reportError(
                    'Email verification',
                    error
                  );
                }
              }}
            >
              Resend Verification Email
            </button>

            {' '}

            <button onClick={() => signOut(auth)}>
              Sign Out
            </button>

            {message && <p>{message}</p>}
          </section>
        </main>
      </Layout>
    );
  }

  // ====================================================
  // AUTHENTICATED MEMBER PORTAL
  // ====================================================

  return (
    <Layout title="Member Portal">
      <main className={styles.wrap}>

        <header className={styles.header}>
          <div>
            <strong>
              PACT Member Portal
            </strong>

            <small>
              {member?.name || user.email}
              {' · '}
              {member?.callSign || 'Account Pending'}
            </small>
          </div>

          <button
            onClick={() => signOut(auth)}
          >
            Sign Out
          </button>
        </header>

        {/* FIREBASE ERROR DIAGNOSTICS */}

        {diagnostics.length > 0 && (
          <section className={styles.panel}>
            <h3>Firebase Diagnostics</h3>

            <p>
              One or more database requests were denied
              or could not be completed.
            </p>

            <ul>
              {diagnostics.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>

            <p>
              Check the browser console for
              additional details.
            </p>
          </section>
        )}

        {message && (
          <p
            role="status"
            className={styles.notice}
          >
            {message}
          </p>
        )}

        {/* MEMBER PROFILE CLAIM */}

        {!memberId ? (
          <ClaimProfile
            user={user}
            notify={setMessage}
          />
        ) : (
          <>
            {/* PORTAL NAVIGATION */}

            <nav
              className={styles.tabs}
              aria-label="Portal Navigation"
            >
              <button
                aria-current={
                  tab === 'training'
                    ? 'page'
                    : undefined
                }
                onClick={() =>
                  setTab('training')
                }
              >
                My Training
              </button>

              <button
                aria-current={
                  tab === 'attendance'
                    ? 'page'
                    : undefined
                }
                onClick={() =>
                  setTab('attendance')
                }
              >
                Record Participation
              </button>

              {['admin', 'leader'].includes(role) && (
                <button
                  aria-current={
                    tab === 'leadership'
                      ? 'page'
                      : undefined
                  }
                  onClick={() =>
                    setTab('leadership')
                  }
                >
                  Leadership
                </button>
              )}

              {[
                'admin',
                'leader',
                'netControl',
              ].includes(role) && (
                <button
                  aria-current={
                    tab === 'net'
                      ? 'page'
                      : undefined
                  }
                  onClick={() =>
                    setTab('net')
                  }
                >
                  Net Control
                </button>
              )}
            </nav>

            {/* TRAINING DASHBOARD */}

            {tab === 'training' && (
              <Training
                  memberId={memberId}
                member={member}
                claims={claims}
              />
            )}

            {/* PARTICIPATION */}

            {tab === 'attendance' && (
              <Participation
                memberId={memberId}
                user={user}
                claims={claims}
                notify={setMessage}
              />
            )}

            {/* LEADERSHIP */}

            {tab === 'leadership' &&
              ['admin', 'leader'].includes(role) && (
                <Leadership
                  approvals={approvals}
                  notify={setMessage}
                  role={role}
                />
              )}

            {/* NET CONTROL */}

            {tab === 'net' &&
              [
                'admin',
                'leader',
                'netControl',
              ].includes(role) && (
                <NetControl
                  notify={setMessage}
                />
              )}
          </>
        )}

        <p className={styles.foot}>
          This portal supplements official PACT
          procedures. N-0 reports are transmitted
          over radio and are not submitted through
          Firebase.
        </p>
      </main>
    </Layout>
  );
}

// ======================================================
// CLAIM EXISTING MEMBER PROFILE
// ======================================================

function ClaimProfile({user, notify}) {
  const [callSign, setCallSign] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadClaim() {
      try {
        const snapshot = await getDoc(
          doc(
            db,
            'accountClaims',
            user.uid
          )
        );

        if (!active) return;

        if (snapshot.exists()) {
          setStatus(
            snapshot.data().status || 'pending'
          );
        }

      } catch (error) {
        console.error(
          'PACT ACCOUNT CLAIMS ERROR:',
          error
        );

        if (active) {
          notify(
            'Account claims: ' +
            errorMessage(error)
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadClaim();

    return () => {
      active = false;
    };
  }, [user.uid]);

  async function submit(event) {
    event.preventDefault();

    try {
      await setDoc(
        doc(
          db,
          'accountClaims',
          user.uid
        ),
        {
          email: user.email,
          name: name.trim(),
          callSign:
            callSign.trim().toUpperCase(),
          status: 'pending',
          createdAt: serverTimestamp(),
        }
      );

      setStatus('pending');

      notify(
        'Profile claim submitted for leadership verification.'
      );

    } catch (error) {
      console.error(
        'PACT PROFILE CLAIM ERROR:',
        error
      );

      notify(
        'Profile claim: ' +
        errorMessage(error)
      );
    }
  }

  return (
    <section className={styles.panel}>
      <h2>
        Claim Your Existing PACT Profile
      </h2>

      <p>
        Leadership may already have your PACT
        membership record.
      </p>

      <p>
        Your account must be linked to that
        record before the training dashboard
        becomes available.
      </p>

      {loading ? (
        <p>Checking profile claim...</p>
      ) : status ? (
        <p>
          Claim Status: <strong>{status}</strong>
        </p>
      ) : (
        <form
          onSubmit={submit}
          className={styles.stack}
        >
          <label>
            Full Name

            <input
              required
              value={name}
              onChange={event =>
                setName(event.target.value)
              }
            />
          </label>

          <label>
            Amateur Radio Call Sign (optional)

            <input
              value={callSign}
              onChange={event =>
                setCallSign(event.target.value)
              }
            />
          </label>

          <button className={styles.primary}>
            Request Profile Claim
          </button>
        </form>
      )}
    </section>
  );
}



 // ======================================================
 // MY TRAINING DASHBOARD
 // ======================================================

function Training({member, claims, memberId}) {
  const currentLevel = Number(
    member?.certificationLevel || 0
  );

  const nextLevel = currentLevel < 4
    ? currentLevel + 1
    : null;

  const currentCertification = LEVELS.find(
    item => item.level === currentLevel
  );

  const nextCertification = LEVELS.find(
    item => item.level === nextLevel
  );

  const categories = [
    'Prerequisites',
    'Equipment',
    'Training',
    'Participation',
    'Optional',
  ];

  function requirementCategory(item) {
    return item.optional
      ? 'Optional'
      : item.category || 'Training';
  }

  function renderRequirement(item, awarded) {
    return (
      <div
        key={item.id}
        style={{
          padding: '14px 0',
          borderBottom: '1px solid var(--ifm-color-emphasis-200)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              color: awarded
                ? '#24824b'
                : 'var(--ifm-color-emphasis-500)',
              fontSize: '18px',
              minWidth: '22px',
            }}
          >
            {awarded ? '✓' : '○'}
          </span>

          <div style={{flex: 1}}>
            <div>
              <strong>
                {item.id} — {item.title}
              </strong>
            </div>

            {item.optional && (
              <small>
                <em>Optional — not required for certification</em>
              </small>
            )}

            {item.requiredCount && (
              <p style={{margin: '6px 0'}}>
                <small>
                  Required: {item.requiredCount}
                  {item.requiredCount === 1
                    ? ' qualifying activity'
                    : ' qualifying activities'}
                </small>
              </p>
            )}

            {item.details?.length > 0 && (
              <ul style={{marginTop: '10px'}}>
                {item.details.map(detail => (
                  <li key={detail}>
                    {detail}
                  </li>
                ))}
              </ul>
            )}

            {item.note && (
              <p style={{margin: '8px 0'}}>
                <small>{item.note}</small>
              </p>
            )}

            <small
              style={{
                color: 'var(--ifm-color-content-secondary)',
              }}
            >
              {item.optional
                ? 'Optional'
                : awarded
                  ? 'Covered by previously awarded certification'
                  : 'Verification not yet recorded'}
            </small>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section>
      <h1>My Training</h1>

      <p>
        Track your PACT certification and review the
        requirements for all four certification levels.
      </p>

      {/* CURRENT CERTIFICATION */}

      <div className={styles.panel}>
        <h2>My Certification</h2>

        <h3>
          {currentCertification
            ? `Level ${currentLevel} — ${currentCertification.name}`
            : 'Not Yet Certified'}
        </h3>

        <p>
          {currentLevel === 4
            ? 'You have achieved Level 4 — Leader, the highest PACT certification.'
            : nextCertification
              ? `Next: Level ${nextLevel} — ${nextCertification.name}`
              : 'Review the certification requirements below.'}
        </p>

        <small>
          Your awarded certification comes from your
          PACT membership record. Individual requirement
          completion evidence is tracked separately.
        </small>
      </div>

      {/* CERTIFICATION LEVELS */}

      <h2>Certification Requirements</h2>

      <p>
        Select any certification level to expand or
        collapse its requirements.
      </p>

      {LEVELS.map(level => {
        const awarded = level.level <= currentLevel;
        const upcoming = level.level === nextLevel;

        return (
          <details
            key={level.level}
            open={undefined}
            defaultOpen={upcoming}
            className={styles.panel}
            style={{
              marginBottom: '18px',
              overflow: 'hidden',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                padding: '8px 0',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  flexDirection: 'column',
                  gap: '6px',
                  verticalAlign: 'middle',
                  paddingLeft: '8px',
                }}
              >
                <strong style={{fontSize: '1.15rem'}}>
                  Level {level.level} — {level.name}
                </strong>

                <small>
                  {awarded
                    ? '✓ Certification awarded'
                    : upcoming
                      ? 'Next certification'
                      : 'Future certification'}
                  {' · '}
                  {level.items.filter(
                    item => !item.optional
                  ).length} required items
                </small>
              </div>
            </summary>

            <div
              style={{
                marginTop: '18px',
                borderTop: '1px solid var(--ifm-color-emphasis-200)',
                paddingTop: '16px',
              }}
            >
              {level.description && (
                <p>{level.description}</p>
              )}

              {awarded && (
                <p>
                  <strong>
                    ✓ Previously awarded certification
                  </strong>
                </p>
              )}

              {upcoming && (
                <p>
                  <strong>
                    This is your next certification level.
                  </strong>
                </p>
              )}

              {categories.map(category => {
                const items = level.items.filter(
                  item =>
                    requirementCategory(item) === category
                );

                if (items.length === 0) {
                  return null;
                }

                return (
                  <div
                    key={category}
                    style={{marginTop: '24px'}}
                  >
                    <h3>{category}</h3>

                    {items.map(item =>
                      renderRequirement(item, awarded)
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}

      {/* PARTICIPATION REQUEST HISTORY */}

      <div className={styles.panel}>
        <h2>My Participation Requests</h2>

        {claims.length === 0 ? (
          <p>No participation requests submitted yet.</p>
        ) : (
          <ul>
            {claims.map(claim => (
              <li key={claim.id}>
                {claim.eventDate}
                {' · '}
                {claim.eventName}
                {' · '}
                <strong>{claim.status}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* OFFICIAL REQUIREMENTS */}

      <div className={styles.panel}>
        <h2>Official Requirements</h2>

        <p>
          The published PACT certification page remains
          the authoritative source for requirements.
        </p>

        <a
          href={OFFICIAL_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          View Official PACT Certification Requirements
        </a>
      </div>
      <TrainingVerification memberId={memberId} currentLevel={member?.certificationLevel} />
    </section>
  );
}

// ======================================================
// RECORD SET AND INTERFACE PARTICIPATION
// ======================================================

function Participation({
  memberId,
  user,
  claims,
  notify,
}) {
  const [kind, setKind] = useState('interface');
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [role, setRole] = useState('Participant');

  async function submit(event) {
    event.preventDefault();

    const date = new Date(
      `${eventDate}T12:00:00`
    );

    if (
      !eventDate ||
      Number.isNaN(date.getTime())
    ) {
      notify('Enter a valid event date.');
      return;
    }

    if (date > new Date()) {
      notify(
        'Only completed activities can be claimed.'
      );
      return;
    }

    try {
      await addDoc(
        collection(
          db,
          'participationClaims'
        ),
        {
          memberId,
          submittedBy: user.uid,
          kind,
          eventName: eventName.trim(),
          eventDate,
          role:
            kind === 'exercise'
              ? role
              : 'Participant',
          status: 'pending',
          createdAt: serverTimestamp(),
        }
      );

      setEventName('');
      setEventDate('');

      notify(
        'Attendance claim submitted for verification.'
      );

    } catch (error) {
      notify(
        'Participation request: ' +
        errorMessage(error)
      );
    }
  }

  return (
    <section>
      <h1>
        Record Training Participation
      </h1>

      <div className={styles.panel}>
        <p>
          Submit attendance for completed
          PACT exercises, SETs, and
          quarterly interface meetings.
        </p>

        <p>
          Weekly training net attendance
          is entered by Net Control.
        </p>

        <form
          onSubmit={submit}
          className={styles.stack}
        >
          <label>
            Activity Type

            <select
              value={kind}
              onChange={event =>
                setKind(event.target.value)
              }
            >
              <option value="interface">
                Interface Meeting
              </option>

              <option value="exercise">
                SET / Training Exercise
              </option>
            </select>
          </label>

          <label>
            Event Name

            <input
              required
              maxLength="100"
              value={eventName}
              onChange={event =>
                setEventName(event.target.value)
              }
            />
          </label>

          <label>
            Date Attended

            <input
              type="date"
              required
              value={eventDate}
              onChange={event =>
                setEventDate(event.target.value)
              }
            />
          </label>

          {kind === 'exercise' && (
            <label>
              Participation Role

              <select
                value={role}
                onChange={event =>
                  setRole(event.target.value)
                }
              >
                <option>Participant</option>
                <option>Field Operator</option>
                <option>Net Control</option>
                <option>EOC Operator</option>
                <option>Exercise Support</option>
              </select>
            </label>
          )}

          <button className={styles.primary}>
            Request Attendance Credit
          </button>
        </form>
      </div>

      <div className={styles.panel}>
        <h3>
          My Participation Requests
        </h3>

        {claims.length === 0 ? (
          <p>No participation requests yet.</p>
        ) : (
          <ul>
            {claims.map(claim => (
              <li key={claim.id}>
                {claim.eventDate}
                {' · '}
                {claim.eventName}
                {' · '}
                <strong>{claim.status}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

 // ======================================================
 // LEADERSHIP DASHBOARD
 // ======================================================

function Leadership({approvals, notify, role}) {
  async function verify(claim, status) {
    try {
      await updateDoc(
        doc(
          db,
          'participationClaims',
          claim.id
        ),
        {
          status,
          reviewedAt: serverTimestamp(),
        }
      );

      notify(
        `Participation marked ${status}.`
      );

    } catch (error) {
      notify(
        'Leadership verification: ' +
        errorMessage(error)
      );
    }
  }

  return (
    <section>
      <h1>
        Leadership Dashboard
      </h1>

      {/* Membership roster and statistics */}
      <AccountApprovals role={role} />
      <MemberRoster role={role} />

      <TrainingReview />

      {/* Attendance verification */}
      <div className={styles.panel}>
        <h2>
          Pending Attendance Requests
        </h2>

        <p>
          {approvals.length} pending requests
        </p>

        {approvals.length === 0 ? (
          <p>
            No pending requests.
          </p>
        ) : (
          <ul className={styles.requirements}>
            {approvals.map(claim => (
              <li key={claim.id}>
                <span>
                  <strong>
                    {claim.eventName}
                  </strong>

                  <small>
                    {claim.eventDate}
                    {' · '}
                    {claim.kind}
                    {' · '}
                    Member ID: {claim.memberId}
                  </small>
                </span>

                <span>
                  <button
                    onClick={() =>
                      verify(
                        claim,
                        'verified'
                      )
                    }
                  >
                    Verify
                  </button>

                  {' '}

                  <button
                    onClick={() =>
                      verify(
                        claim,
                        'rejected'
                      )
                    }
                  >
                    Reject
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p>
        Membership approval and certification
        awards require additional administrator
        functions that will be implemented later.
      </p>
    </section>
  );
}

// ======================================================
// WEEKLY NET CONTROL ATTENDANCE
// ======================================================

function NetControl({notify}) {
  const [date, setDate] = useState(
    new Date().toLocaleDateString('en-CA')
  );

  const [callSign, setCallSign] = useState('');
  const [memberId, setMemberId] = useState('');
  const [served, setServed] = useState(false);
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    if (!date) return;

    const sessionId = `training-${date}`;

    const attendanceQuery = query(
      collection(db, 'netAttendance'),
      where('sessionId', '==', sessionId)
    );

    return onSnapshot(
      attendanceQuery,
      snapshot => {
        setEntries(
          snapshot.docs.map(item => ({
            id: item.id,
            ...item.data(),
          }))
        );
      },
      error => {
        console.error(
          'PACT NET ATTENDANCE ERROR:',
          error
        );

        notify(
          'Net attendance: ' +
          errorMessage(error)
        );
      }
    );
  }, [date]);

  async function checkIn(event) {
    event.preventDefault();

    const normalizedCall =
      callSign.trim().toUpperCase();

    const id = memberId.trim();

    if (!normalizedCall || !id) {
      notify(
        'Enter both a member ID and call sign.'
      );
      return;
    }

    try {
      const sessionId = `training-${date}`;

      await setDoc(
        doc(
          db,
          'netAttendance',
          `${sessionId}_${id}`
        ),
        {
          sessionId,
          memberId: id,
          callSign: normalizedCall,
          role:
            served
              ? 'netControl'
              : 'checkIn',
          date,
          verified: true,
          enteredAt: serverTimestamp(),
        }
      );

      setCallSign('');
      setMemberId('');
      setServed(false);

      notify(
        'Attendance successfully recorded.'
      );

    } catch (error) {
      notify(
        'Net Control: ' +
        errorMessage(error)
      );
    }
  }

  return (
    <section>
      <h1>
        Weekly Training Net Attendance
      </h1>

      <div className={styles.panel}>
        <p>
          Record confirmed check-ins for
          the weekly PACT training net.
        </p>

        <form
          onSubmit={checkIn}
          className={styles.stack}
        >
          <label>
            Net Date

            <input
              type="date"
              required
              value={date}
              onChange={event =>
                setDate(event.target.value)
              }
            />
          </label>

          <label>
            Member ID

            <input
              required
              value={memberId}
              onChange={event =>
                setMemberId(event.target.value)
              }
            />
          </label>

          <label>
            Amateur Radio Call Sign

            <input
              required
              value={callSign}
              onChange={event =>
                setCallSign(event.target.value)
              }
            />
          </label>

          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={served}
              onChange={event =>
                setServed(event.target.checked)
              }
            />

            Served as Net Control
          </label>

          <button className={styles.primary}>
            Record Check-in
          </button>
        </form>
      </div>

      <div className={styles.panel}>
        <h3>
          Recorded Check-ins: {entries.length}
        </h3>

        {entries.length === 0 ? (
          <p>No check-ins recorded for this date.</p>
        ) : (
          <ul>
            {entries.map(entry => (
              <li key={entry.id}>
                {entry.callSign}
                {' — '}
                {entry.role}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
