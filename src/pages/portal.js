import {canAccessPortal,effectiveMembershipRole,membershipStatus} from '../lib/membershipStatus.mjs';
import {sharedSnapshot as onSnapshot} from '../lib/pactSharedSnapshot';
import PermissionsAdministration from '../components/PermissionsAdministration';
import PersonalReadiness from '../components/PersonalReadiness';
import MemberCapabilities from '../components/MemberCapabilities';
import ResourcesDashboard, {useResourcePrintConfirmation, useFieldManualPrintConfirmation, ResourcesPrintBadge, AuthenticationCardAdministration} from '../components/ResourcesDashboard';

import React, {useEffect, useRef, useState} from 'react';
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
  onSnapshot as firebaseSnapshot,
  query,
  where,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

import {auth, db, configured} from '../lib/pactFirebase';
import {LEVELS, OFFICIAL_URL} from '../lib/requirements';
import styles from './portal.module.css';
import './portalTraining.css';
import MemberRoster from '../components/MemberRoster';
import MemberProfile, {ProfileUpdateReview} from '../components/MemberProfile';
import PactLeaderboard, {LeaderboardPublisher} from '../components/PactLeaderboard';
import MembershipMap from '../components/MembershipMap';
import AccountApprovals from '../components/AccountApprovals';
import {LeadershipTabBadge, TrainingTabBadge, AchievementsTabBadge, AttendanceTabBadge, ReadinessTabBadge} from '../components/PortalTabNotifications';
import {RequirementRequestHistory, TrainingReview, TrainingProgress, InlineRequirementRequest, isMemberSubmittable} from '../components/TrainingVerification';
// PACT attendance workspace v1
import '../components/AttendanceWorkspace.css';
import NetAttendanceManager from '../components/NetAttendanceManager';
import GroupAttendanceManager from '../components/GroupAttendanceManager';
import {calculateNetProgress} from '../lib/netProgress';
import {calculateParticipationProgress} from '../lib/participationProgress';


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
  const [welcomeLoginPending, setWelcomeLoginPending] = useState(false);
  const [welcomeSignInUid, setWelcomeSignInUid] = useState(null);
  const [welcomeFinishedUid, setWelcomeFinishedUid] = useState(null);

  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const passwordResetLock = useRef(false);
  const [passwordResetState, setPasswordResetState] = useState('idle');
  const [passwordResetNotice, setPasswordResetNotice] = useState('');

  const [message, setMessage] = useState('');
  const [diagnostics, setDiagnostics] = useState([]);

  const [memberId, setMemberId] = useState(null);
  const [member, setMember] = useState(null);
  const [roleRecord, setRoleRecord] = useState(null);
  const [profileAuthorized,setProfileAuthorized]=useState(false);
  const role=effectiveMembershipRole(roleRecord,member);
  const printConfirmation = useResourcePrintConfirmation(user?.uid, memberId, Boolean(user?.emailVerified && memberId && profileAuthorized && member && canAccessPortal(member)));
  const manualConfirmation = useFieldManualPrintConfirmation(user?.uid, memberId, Boolean(user?.emailVerified && memberId && profileAuthorized && member && canAccessPortal(member)));

  const [tab, setTab] = useState('training');
  const previousDashboard = useRef('training');


  const welcomeVisible = !!welcomeSignInUid && !loading &&
    user?.uid === welcomeSignInUid && user.emailVerified &&
    !!memberId && profileAuthorized && canAccessPortal(member);
  // Keep the branded transition visible while the live membership check completes.
  const welcomeAwaitingProfile = !!welcomeSignInUid &&
    user?.uid === welcomeSignInUid && user.emailVerified &&
    !!memberId && !!member && canAccessPortal(member) && !profileAuthorized;

  // If server confirmation stalls, return to the existing access-status screen.
  useEffect(() => {
    if (!welcomeAwaitingProfile || loading) return;
    const timer = window.setTimeout(() => setWelcomeSignInUid(null), 10000);
    return () => window.clearTimeout(timer);
  }, [welcomeAwaitingProfile, loading, welcomeSignInUid]);

  const welcomeFirstName = member?.firstName?.trim() || member?.name?.trim().split(/\s+/)[0] || '';

  useEffect(() => {
    if (!welcomeVisible) return;
    const timer = window.setTimeout(() => {
      setWelcomeFinishedUid(welcomeSignInUid);
      setWelcomeSignInUid(null);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [welcomeVisible, welcomeSignInUid]);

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
        setRoleRecord(null);
        setProfileAuthorized(false);
        setTab('training');
        previousDashboard.current='training';

        setDiagnostics([]);
        setMessage('');

        if (!currentUser) {
          setWelcomeSignInUid(null);
          setWelcomeFinishedUid(null);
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

            setRoleRecord(adminRecord.data());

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

  // Membership status and role changes are applied to existing sessions.
  useEffect(()=>{
    setProfileAuthorized(false);
    if(!memberId||!user?.uid||!user.emailVerified||!db)return;
    let live=true;
    const stopProfile=firebaseSnapshot(doc(db,'members',memberId),{includeMetadataChanges:true},snap=>{
      if(!live||snap.metadata.fromCache)return;
      setMember(snap.exists()?snap.data():null);setProfileAuthorized(snap.exists());
    },()=>{if(live){setProfileAuthorized(false);setMember(null);}});
    const stopRole=firebaseSnapshot(doc(db,'adminUsers',user.uid),{includeMetadataChanges:true},snap=>{
      if(live&&!snap.metadata.fromCache)setRoleRecord(snap.exists()?snap.data():null);
    },()=>{if(live)setRoleRecord(null);});
    return ()=>{live=false;stopProfile();stopRole();};
  },[memberId,user?.uid,user?.emailVerified]);

  // ====================================================
  // LOGIN AND REGISTRATION
  // ====================================================


  // ====================================================
  // PASSWORD RESET
  // ====================================================

  async function handlePasswordReset() {
    if (passwordResetLock.current) return;
    setMessage('');
    const resetEmail = email.trim();
    if (!resetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail)) {
      setPasswordResetNotice('Enter a valid email address above, then select Forgot Password.');
      return;
    }
    passwordResetLock.current = true;
    setPasswordResetState('sending');
    setPasswordResetNotice('Requesting password reset…');
    const successNotice = 'Check your email inbox for a password reset link. If an account exists for the email address entered, you should receive an email shortly. Check your spam or junk folder if you do not see it.';
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setPasswordResetState('sent');
      setPasswordResetNotice(successNotice);
    } catch (error) {
      if (error?.code === 'auth/user-not-found') {
        setPasswordResetState('sent');
        setPasswordResetNotice(successNotice);
      } else if (error?.code === 'auth/too-many-requests') {
        setPasswordResetState('limited');
        setPasswordResetNotice('Too many reset requests. Check your inbox and spam folder for an earlier email, or try again later.');
      } else {
        passwordResetLock.current = false;
        setPasswordResetState('idle');
        setPasswordResetNotice('Unable to request a password reset. Check your email address and connection, then try again.');
      }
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
        setWelcomeLoginPending(true);
        const signedIn = await signInWithEmailAndPassword(
          auth, email, password
        );
        setWelcomeFinishedUid(null);
        setWelcomeSignInUid(signedIn.user.uid);
        setWelcomeLoginPending(false);
      }

    } catch (error) {
      setWelcomeLoginPending(false);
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
          <h1>Member Portal</h1>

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

  if (loading || welcomeLoginPending || welcomeAwaitingProfile || welcomeVisible) {
    return (
      <Layout title="Member Portal">
        <section
          className={styles.welcomeScreen}
          role="status"
          aria-live="polite"
        >
          <div className={styles.welcomeContent}>
            <img
              src="/img/pact_logo_transparent.png"
              alt=""
              width="112"
              height="112"
            />
            <h1>{welcomeVisible ? (welcomeFirstName ? `Welcome, ${welcomeFirstName}!` : 'Welcome!') : 'Member Portal'}</h1>
            <p>Provo Auxiliary Communications Team</p>
            <div
              key={welcomeVisible ? 'greeting' : 'loading'}
              className={styles.welcomeTrack}
              aria-hidden="true"
            >
              <span />
            </div>
            <small>Loading your Member Portal...</small>
          </div>
        </section>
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
          <section className={`${styles.panel} ${styles.authPanel}`}>
            <div className={styles.authBrand}>
              <img src="/img/pact-logo.png" alt="Provo Auxiliary Communications Team logo" width="96" height="96" />
              <h1>Member Portal</h1>
              <p style={{ fontSize: '1.25rem', fontWeight: 600 }}>Provo Auxiliary Communications Team</p>
            </div>
            <h2>
              {authMode === 'login'
                ? 'Member Sign In'
                : 'Create an Account'}
            </h2>
            {authMode === 'register' && (
              <div className={styles.authJoinNotice}>
                <strong>Not a PACT member yet?</strong>
                <p>Please <a href="/docs/get-involved/">apply to join PACT</a> before creating a Member Portal account. Creating an account does not register you as a PACT member.</p>
              </div>
            )}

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

              <div className={styles.authPasswordGroup}>
                <label htmlFor="pact-auth-password">Password</label>
                <span className={styles.authPasswordField}>
                  <input
                    id="pact-auth-password"
                    type={showAuthPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    minLength="8"
                    required
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                  />
                  <button type="button" className={styles.authPasswordToggle}
                    aria-label={showAuthPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showAuthPassword}
                    onClick={() => setShowAuthPassword(value => !value)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                      {showAuthPassword && <path d="M3 3l18 18" />}
                    </svg>
                  </button>
                </span>
              </div>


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
    disabled={passwordResetState !== 'idle'}
  >
    {passwordResetState === 'sending' ? 'Sending…' : passwordResetState === 'sent' ? 'Password reset requested' : passwordResetState === 'limited' ? 'Reset temporarily unavailable' : 'Forgot Password?'}
  </button>
)}
{authMode === 'login' && passwordResetNotice && (
  <p role="status" aria-live="polite" className={`${styles.authResetNotice} ${passwordResetState === 'sent' ? styles.authResetSuccess : ''}`}>
    {passwordResetNotice}
  </p>
)}

            </form>

            <div className={styles.authSwitch}>
              <span>{authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}</span>
              <button type="button" className={styles.linkButton}
                onClick={() => {
                  setShowAuthPassword(false);
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                }}>
                {authMode === 'login' ? 'Create an Account' : 'Sign In'}
              </button>
            </div>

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
      <main className={`${styles.wrap} ${styles.dashboardWrap} ${welcomeFinishedUid === user.uid ? styles.welcomeReveal : ''}`}>

        <header className={`${styles.header} ${styles.portalHeader}`}>
          <div className={styles.headerIdentity}>
          <div>
            <strong>
              PACT Member Portal
            </strong>

            <small>
              {member?.name || user.email}
              {' · '}
              {[member?.callSign, member?.gmrsCallSign]
                .filter(Boolean).join(' · ') || 'Account Pending'}
            </small>
          </div>

          <div className={styles.headerActions}>
            {memberId && profileAuthorized && member && canAccessPortal(member) && <button type="button"
              aria-current={tab==='profile'?'page':undefined} onClick={()=>{
                if(tab!=='profile')previousDashboard.current=tab;
                setTab('profile');
              }}>My Profile</button>}
            <button type="button" onClick={() => signOut(auth)}>Sign Out</button>
          </div>
          </div>
          {memberId && profileAuthorized && member && canAccessPortal(member) && (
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
                Training
                <TrainingTabBadge key={`training-${user.uid}-${memberId}`} uid={user.uid} memberId={memberId} active={tab === 'training'}/>
              </button>
              <button aria-current={tab === 'leaderboard' ? 'page' : undefined}
                onClick={() => setTab('leaderboard')}>
                Achievements
                <AchievementsTabBadge key={`achievements-${user.uid}-${memberId}`} uid={user.uid} memberId={memberId} level={member?.certificationLevel} active={tab === 'leaderboard'}/>
              </button>
              <button aria-current={tab === 'readiness' ? 'page' : undefined} onClick={() => setTab('readiness')}>
                Readiness
                <ReadinessTabBadge key={`readiness-${user.uid}-${memberId}`} memberId={memberId}/>
              </button>

              <button aria-current={tab === 'resources' ? 'page' : undefined} onClick={() => setTab('resources')}>
                Resources
                <ResourcesPrintBadge confirmation={printConfirmation} manualConfirmation={manualConfirmation}/>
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
                  <LeadershipTabBadge key={`${user.uid}-${role}`} />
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
                  Attendance
                  <AttendanceTabBadge key={`nets-${user.uid}-${role}`}/>
                </button>
              )}
            </nav>
            </>
          )}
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

        {memberId && (!profileAuthorized || !member || !canAccessPortal(member)) ? (
          <section className={styles.panel}><h2>{membershipStatus(member)==='archived'?'Membership archived':'Membership access unavailable'}</h2><p>{membershipStatus(member)==='archived'?'Your historical membership records have been retained. Contact PACT leadership if you wish to restore membership.':'Waiting for an authorized membership profile. If this persists, contact PACT leadership.'}</p></section>
        ) : !memberId ? (
          <ClaimProfile
            user={user}
            notify={setMessage}
          />
        ) : (
          <>
            {membershipStatus(member)==='leave' && <p className={styles.notice}>Membership on leave — excluded from current membership statistics and rankings.</p>}


            {tab==='profile' && <MemberProfile key={user.uid+'-'+memberId} member={member} memberId={memberId} user={user}
              onBack={()=>setTab(previousDashboard.current==='leadership'&&!['admin','leader'].includes(role)||previousDashboard.current==='net'&&!['admin','leader','netControl'].includes(role)?'training':previousDashboard.current)}
              onCapabilities={()=>setTab('readiness')}/>}
            {/* TRAINING DASHBOARD */}

            {tab === 'training' && (
              <Training
                member={member}
                memberId={memberId}
                key={memberId}
                printConfirmation={printConfirmation}
                manualConfirmation={manualConfirmation}
                onOpenResources={()=>setTab('resources')}
              />
            )}

            {tab === 'leaderboard' && (<>
              <h1 className={styles.dashboardTitle}>Achievements Dashboard</h1>
              <PactLeaderboard memberId={memberId} callSign={member?.callSign} />
            </>)}

            {tab === 'readiness' && (
              <>
                <h1 className={styles.dashboardTitle}>Readiness Dashboard</h1>
                <PersonalReadiness key={memberId} memberId={memberId} member={member} />
                <MemberCapabilities key={'capabilities-'+memberId} memberId={memberId} />
              </>
            )}

            {tab === 'resources' && (
              <>
                <h1 className={styles.dashboardTitle}>Resources Dashboard</h1>
                <ResourcesDashboard key={user.uid + '-' + memberId} uid={user.uid} printConfirmation={printConfirmation} manualConfirmation={manualConfirmation} />
              </>
            )}

            {/* LEADERSHIP */}

            {tab === 'leadership' &&
              ['admin', 'leader'].includes(role) && (
                <Leadership
                  key={user.uid}
                  notify={setMessage}
                  role={role}
                  ownMemberId={memberId}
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

function binderResourceStatus(confirmation, notPublishedLabel) {
  if (!confirmation?.ready) return {label:confirmation?.unavailable ? 'Unavailable' : 'Checking…', complete:false, tone:'unverified'};
  if (confirmation.version === 0) return {label:notPublishedLabel, complete:true, tone:'optional'};
  return {label:confirmation.checked ? '✓ Print confirmed' : 'Print confirmation needed', complete:confirmation.checked, tone:confirmation.checked ? 'verified' : 'pending'};
}

// Public certification page destinations; new tabs preserve portal state.
const CERTIFICATION_REQUIREMENT_LINKS = {
  '1.6': 'https://provoauxiliarycommunicationsteam.com/docs/resources/apparel/',
  '2.7': 'https://training.fema.gov/programs/independent-study/courseoverview.aspx?code=IS-100.c&lang=en',
  '2.8': 'https://training.fema.gov/programs/independent-study/courseoverview.aspx?code=IS-700.b&lang=en',
  '3.3': 'https://training.fema.gov/programs/independent-study/courseoverview.aspx?code=IS-800.d&lang=en',
};
const CERTIFICATION_BINDER_LINKS = {
  'Provo Street Map': 'https://provoauxiliarycommunicationsteam.com/files/provo-street-map.pdf',
  'PACT District & Frequency Map': 'https://provoauxiliarycommunicationsteam.com/files/pact-map-v1-2.pdf',
};

function Training({member, memberId, printConfirmation, manualConfirmation, onOpenResources}) {
  const [claims, setClaims] = useState([]);
  const [claimsReady, setClaimsReady] = useState(false);
  const [claimsError, setClaimsError] = useState('');
  useEffect(() => {
    if (!db || !memberId) return;
    setClaimsReady(false); setClaimsError('');
    return onSnapshot(query(collection(db, 'participationClaims'), where('memberId', '==', memberId)), snapshot => {
      setClaims(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
      setClaimsReady(true); setClaimsError('');
    }, error => {setClaimsReady(false); setClaimsError(error.message || 'Unable to load participation records.');});
  }, [memberId]);
  const currentLevel = Number(member?.certificationLevel || 0);
  const nextLevel = currentLevel < 4 ? currentLevel + 1 : null;
  const manualBinder = binderResourceStatus(manualConfirmation, 'Coming Soon — not required yet');
  const cardBinder = binderResourceStatus(printConfirmation, 'Not currently issued — not required yet');
  const binderResourcesReady = manualBinder.complete && cardBinder.complete;
  const categories = ['Prerequisites', 'Equipment', 'Training', 'Participation', 'Optional'];
  const [netRecords, setNetRecords] = useState([]);
  const [netError, setNetError] = useState('');
  const [requirementClaims, setRequirementClaims] = useState([]);
  const [requirementError, setRequirementError] = useState('');
  const [requirementReady,setRequirementReady]=useState(false);
  const [inlineRequest,setInlineRequest]=useState('');

  useEffect(()=>{setInlineRequest('');},[memberId]);
  // Keep requirement status in sync with the verification request panel.
  useEffect(() => {
    setRequirementReady(false);
    if (!db || !memberId) {
      setRequirementClaims([]);
      return;
    }
    setRequirementClaims([]);
    return onSnapshot(
      query(collection(db, 'trainingClaims'), where('memberId', '==', memberId)),
      snapshot => {
        setRequirementClaims(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
        setRequirementError('');
        setRequirementReady(true);
      },
      error => {setRequirementReady(false);setRequirementError(error.message || 'Unable to load requirement requests.');},
    );
  }, [memberId]);

  const latestRequirementClaims = new Map();
  for (const claim of requirementClaims) {
    const previous = latestRequirementClaims.get(claim.requirementId);
    const timestamp = claim.createdAt?.toMillis?.() || 0;
    const previousTimestamp = previous?.createdAt?.toMillis?.() || 0;
    if (!previous || (previous.status !== 'verified' && (claim.status === 'verified' || (claim.status === 'pending' && previous.status !== 'pending') || (previous.status !== 'pending' && timestamp >= previousTimestamp) || (claim.status === 'pending' && timestamp >= previousTimestamp)))) {
      latestRequirementClaims.set(claim.requirementId, claim);
    }
  }

  useEffect(() => {
    if (!db || !memberId) return;
    return onSnapshot(
      query(collection(db, 'netAttendance'), where('memberId', '==', memberId)),
      snapshot => { setNetRecords(snapshot.docs.map(d => d.data())); setNetError(''); },
      error => setNetError(error.message || 'Unable to load net attendance.'),
    );
  }, [memberId]);
  const netProgress = calculateNetProgress(netRecords, currentLevel);
  const participationProgress = calculateParticipationProgress(claims, currentLevel);

  return (
    <section className="pact-certification-dashboard">
      <h1 className={styles.dashboardTitle}>Training Dashboard</h1>

      <p>Review certification requirements, monitor your progress, and submit completed activities for verification.</p>
      <TrainingProgress memberId={memberId} currentLevel={currentLevel} />
      {netError && <p role="alert">Net attendance: {netError}</p>}
      {claimsError && <p role="alert">Participation records: {claimsError}</p>}
      {requirementError && <p role="alert">Requirement requests: {requirementError}</p>}
      <h2>Certification Requirements</h2>
      <div className="pact-training-grid">
        {LEVELS.map(group => {
          const awarded = group.level <= currentLevel;
          const upcoming = group.level === nextLevel;
          return (
            <div key={group.level} className={`pact-cert-step pact-cert-step--${awarded ? 'awarded' : upcoming ? 'next' : 'future'}`}>
              <span className="pact-cert-step-rail" aria-hidden="true">
                <span className="pact-cert-step-marker">
                  {upcoming ? <span className="pact-cert-step-dot"/> : group.level}
                </span>
              </span>
              <details className={`${styles.panel} pact-training-level`}>
              <summary className="pact-training-summary pact-cert-summary">
                <span className="pact-cert-chevron" aria-hidden="true"/>
                <span className="pact-cert-heading">
                  <strong>Level {group.level} — {group.name}</strong>
                  <small>{group.items.filter(item => !item.optional).length} required items</small>
                </span>
                <span className={`pact-cert-status pact-cert-status--${awarded ? 'awarded' : upcoming ? 'next' : 'future'}`}>
                  {awarded ? '✓ Certification awarded' : upcoming ? 'In progress' : 'Future certification'}
                </span>
              </summary>
              <div className="pact-training-details">
                <p><a className="button button--outline button--primary button--sm" href={OFFICIAL_URL} target="_blank" rel="noopener noreferrer">Official Level {group.level} requirements</a></p>
                {categories.map(category => {
                  const items = group.items.filter(item => item.optional ? category === 'Optional' : (item.category || 'Training') === category);
                  if (!items.length) return null;
                  return (
                    <div key={category}>
                      <h3>{category}</h3>
                      {items.map(item => {
                        const attendance = netProgress[item.id] || participationProgress[item.id];
                        const request = latestRequirementClaims.get(item.id);
                        const status = request?.status;
                        const attendanceComplete = Boolean(attendance && attendance.done >= attendance.required);
                        const completed = awarded || (item.id === '1.1' && Boolean(memberId)) || (item.type === 'prerequisite' && Number.isInteger(item.prerequisiteLevel) && item.prerequisiteLevel > 0 && currentLevel >= item.prerequisiteLevel) || attendanceComplete || status === 'verified';

                        const canRequest = !completed && isMemberSubmittable(item) &&
                          !requirementClaims.some(c => c.requirementId === item.id && c.status === 'pending');
                        const binder = item.id === '1.4';
                        const binderInProgress = binder && currentLevel === 0;
                        const binderBlocked = binderInProgress && !binderResourcesReady;
                        const badgeStatus = completed
                          ? 'verified'
                          : status === 'pending'
                            ? 'pending'
                            : status === 'rejected'
                              ? 'rejected'
                              : item.optional
                                ? 'optional'
                                : attendance && attendance.done > 0
                                  ? 'progress'
                                  : 'unverified';
                        const badgeLabel = {
                          verified: 'Verified',
                          pending: 'Pending Approval',
                          rejected: 'Rejected',
                          optional: 'Optional',
                          progress: 'In Progress',
                          unverified: 'Not Verified',
                        }[badgeStatus];

                        return (
                          <div key={item.id} className="pact-training-requirement">
                            <span aria-hidden="true">{completed ? '✓' : '○'}</span>
                            <div>
                              <div className="pact-training-requirement-heading">
                                <strong>{item.id} — {CERTIFICATION_REQUIREMENT_LINKS[item.id] ?
                                  <a href={CERTIFICATION_REQUIREMENT_LINKS[item.id]} target="_blank" rel="noopener noreferrer">{item.title}</a> : item.title}</strong>
                                <span className={`pact-request-status pact-request-status--${badgeStatus} pact-training-inline-status`}>
                                  {badgeLabel}
                                </span>
                                {canRequest && (
                                  <button type="button" className="button button--outline button--primary button--sm pact-inline-request-button"
                                    disabled={!requirementReady || binderBlocked} aria-expanded={inlineRequest === item.id}
                                    onClick={()=>setInlineRequest(old=>old===item.id?'':item.id)}>
                                    {requirementError ? 'Verification unavailable' : !requirementReady ? 'Loading verification status...' : inlineRequest===item.id ? 'Close Request' : 'Request Verification'}
                                  </button>
                                )}
                              </div>
                              {attendance && !awarded && (
                                <p><small>Verified activities: {attendance.done} / {attendance.required}</small></p>
                              )}
                              {item.requiredCount && !attendance && (
                                <p><small>Required: {item.requiredCount}</small></p>
                              )}
                              {binder ? <>
                                <ul>
                                  {[
                                    ['PACT Field Manual', manualBinder],
                                    ['Authentication Card', cardBinder],
                                  ].map(([label, resource]) => <li key={label}>
                                    <a href="#resources" onClick={e => {
                                      e.preventDefault();
                                      onOpenResources();
                                    }}>{label}</a>{' '}
                                    <span
                                      role="status"
                                      className={`pact-request-status pact-request-status--${resource.tone}`}
                                      style={resource.tone === 'optional' ? {
                                        backgroundColor: 'var(--ifm-color-emphasis-200)',
                                        color: 'var(--ifm-color-emphasis-800)',
                                        borderColor: 'var(--ifm-color-emphasis-300)',
                                      } : undefined}
                                    >{resource.label}</span>
                                  </li>)}
                                  {[
                                    'Provo Street Map',
                                    'PACT District & Frequency Map',
                                    'Notebook',
                                    'Zipper pouch with writing utensils',
                                    'Radio manual for handheld radio',
                                  ].map(detail => <li key={detail}>{CERTIFICATION_BINDER_LINKS[detail] ?
                                    <a href={CERTIFICATION_BINDER_LINKS[detail]} target="_blank" rel="noopener noreferrer">{detail}</a> : detail}</li>)}
                                </ul>
                                
                                {binderInProgress ? <>
                                  {!completed && binderBlocked && <p><small>Confirm the current issued resources before requesting verification. Unpublished or unissued resources are not required yet.</small></p>}
                                  <p><small>Print confirmations are member-reported; leadership still verifies the documentation binder. Existing approvals remain valid.</small></p>
                                </> : <p><small>Print confirmations reflect current resources and do not affect previously earned certifications.</small></p>}
                              </> : item.details?.length > 0 && (
                                <ul>{item.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
                              )}
                              {item.note && <p><small>{item.note}</small></p>}
                              {!completed && status === 'rejected' && request?.reviewNote && (
                                <p className="pact-requirement-feedback"><small><strong>Leadership feedback:</strong> {request.reviewNote}</small></p>
                              )}


                              {canRequest && !binderBlocked && inlineRequest === item.id && requirementReady && (
                                <InlineRequirementRequest key={`${memberId}-${item.id}`} memberId={memberId} item={item} onClose={()=>setInlineRequest('')}/>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </details>
            </div>
          );
        })}
      </div>
      <div className="pact-training-requests-grid pact-training-requests-stacked">
        {/* PACT training default panels */}
        <details className="pact-training-request-column pact-requirement-history">
          <summary className="pact-training-summary pact-history-summary">
            <span className="pact-history-chevron" aria-hidden="true" />
            <span className="pact-history-heading">
              <strong>My Participation Requests</strong>
              <small>Submit attendance for events, Interface Meetings, and exercises</small>
            </span>
            {claimsReady && <span className="pact-history-count">{claims.filter(claim => claim.status === 'pending').length} pending</span>}
          </summary>
          <div className="pact-training-details">
            <Participation memberId={memberId} user={auth?.currentUser} claims={claims} claimsReady={claimsReady} inline />
          </div>
        </details>
        <RequirementRequestHistory claims={requirementClaims} ready={requirementReady} error={requirementError} />
      </div>
      
    </section>
  );
}

 // ======================================================
 // RECORD SET AND INTERFACE PARTICIPATION
 // ======================================================

const PACT_ACTIVITY_OPTIONS = {
  event: [
    'Provo Half Marathon',
    'Provo Freedom Festival Parade',
    'Hike & Light the Y',
  ],
  interface: [
    'Quarterly Interface Meeting',
  ],
  exercise: [
    'Provo Prepared Emergency Communications Exercise',
    'Simulated Emergency Test (SET)',
  ],
};

function RequestStatus({status}) {
  const safe = ['pending', 'verified', 'rejected'].includes(status)
    ? status
    : 'pending';

  return (
    <span
      className={`pact-request-status pact-request-status--${safe}`}
    >
      {safe === 'pending'
        ? 'Pending'
        : safe === 'verified'
          ? 'Verified'
          : 'Rejected'}
    </span>
  );
}

function Participation({
  memberId,
  user,
  claims,
  claimsReady = true,
  notify = () => {},
  inline = false,
}) {
  const [kind, setKind] = useState('event');
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [role, setRole] = useState('Participant');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const localToday = () => {
    const d = new Date();

    return (
      `${d.getFullYear()}-` +
      `${String(d.getMonth() + 1).padStart(2, '0')}-` +
      `${String(d.getDate()).padStart(2, '0')}`
    );
  };

  // The form remains disabled until an activity and
  // a valid, non-future date have been selected.
  const validActivity =
    PACT_ACTIVITY_OPTIONS[kind]?.includes(eventName) || false;

  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(eventDate) &&
    eventDate <= localToday() &&
    !Number.isNaN(
      new Date(`${eventDate}T12:00:00`).getTime()
    );

  const canSubmit =
    claimsReady &&
    !busy &&
    Boolean(memberId) &&
    Boolean(user) &&
    validActivity &&
    validDate;

  async function submit(event) {
    event.preventDefault();

    setError('');
    setNotice('');

    // Prevent submission even if the form is
    // submitted using the keyboard.
    if (!canSubmit) {
      return setError(
        'Please select an activity and a valid date attended.'
      );
    }

    // Avoid duplicate pending or verified requests.
    const alreadySubmitted = claims.some(
      claim =>
        claim.eventDate === eventDate &&
        claim.kind === kind &&
        claim.eventName === eventName &&
        ['pending', 'verified'].includes(claim.status)
    );

    if (alreadySubmitted) {
      return setError(
        'This activity is already pending or verified.'
      );
    }

    setBusy(true);

    try {
      await addDoc(
        collection(db, 'participationClaims'),
        {
          memberId,
          submittedBy: user.uid,
          kind,
          eventName,
          eventDate,
          role:
            kind === 'exercise'
              ? role
              : 'Participant',
          status: 'pending',
          createdAt: serverTimestamp(),
        }
      );

      // Reset the form after successful submission.
      setEventName('');
      setEventDate('');
      setRole('Participant');

      setNotice(
        'Participation request submitted for verification.'
      );

      if (!inline) {
        notify(
          'Participation request submitted for verification.'
        );
      }
    } catch (e) {
      setError(
        e.message ||
        'Could not submit participation request.'
      );
    } finally {
      setBusy(false);
    }
  }

  const pendingClaims = claims
    .filter(claim => claim.status === 'pending')
    .sort((a, b) =>
      (b.eventDate || '').localeCompare(a.eventDate || '')
    );

  return (
    <section
      className={inline ? 'pact-activity-panel' : ''}
    >
      {!inline && <h2>Record Participation</h2>}

      <p>
        Record PACT events, interface meetings, and
        exercises. Weekly net check-ins are entered
        by Net Control.
      </p>

      {error && (
        <p
          role="alert"
          className="pact-request-error"
        >
          {error}
        </p>
      )}

      {notice && (
        <p role="status">{notice}</p>
      )}

      <form
        onSubmit={submit}
        className="pact-request-form"
      >
        {/* CATEGORY */}

        <label>
          Category

          <select
            value={kind}
            onChange={e => {
              setKind(e.target.value);
              setEventName('');
              setRole('Participant');
              setError('');
              setNotice('');
            }}
          >
            <option value="event">
              Events
            </option>

            <option value="interface">
              Meetings (Interface)
            </option>

            <option value="exercise">
              Exercises
            </option>
          </select>
        </label>

        {/* ACTIVITY */}

        <label>
          Activity

          <select
            required
            value={eventName}
            onChange={e => {
              setEventName(e.target.value);
              setError('');
            }}
          >
            <option value="" disabled>
              Select an activity
            </option>

            {PACT_ACTIVITY_OPTIONS[kind].map(name => (
              <option
                key={name}
                value={name}
              >
                {name}
              </option>
            ))}
          </select>
        </label>

        {/* DATE ATTENDED */}

        <label>
          Date attended

          <input
            type="date"
            required
            value={eventDate}
            max={localToday()}
            onChange={e => {
              setEventDate(e.target.value);
              setError('');
            }}
          />
        </label>

        {/* EXERCISE ROLE */}

        {kind === 'exercise' && (
          <label>
            Participation role

            <select
              value={role}
              onChange={e =>
                setRole(e.target.value)
              }
            >
              {[
                'Participant',
                'Field Operator',
                'Net Control',
                'EOC Operator',
                'Exercise Support',
              ].map(r => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* SUBMIT BUTTON */}

        <button
          type="submit"
          className="button button--primary"
          disabled={!canSubmit}
          style={{
            opacity: canSubmit ? 1 : 0.55,
            cursor: canSubmit
              ? 'pointer'
              : 'not-allowed',
          }}
        >
          {busy
            ? 'Submitting…'
            : 'Request Participation Credit'}
        </button>
      </form>

      {/* PENDING PARTICIPATION REQUESTS */}

      <h3>
        Pending Participation Verification
      </h3>

      {!claimsReady ? <p>Participation records are not yet available.</p> : pendingClaims.length === 0 ? (
        <p>
          No participation requests awaiting verification.
        </p>
      ) : (
        <div className="pact-request-list">
          {pendingClaims.map(claim => (
            <div
              className="pact-request-item"
              key={claim.id}
            >
              <div>
                <strong>
                  {claim.eventName}
                </strong>

                <small>
                  {claim.eventDate}
                  {' · '}
                  {claim.kind === 'interface'
                    ? 'Meeting'
                    : claim.kind === 'exercise'
                      ? 'Exercise'
                      : 'Event'}
                </small>
              </div>

              <RequestStatus
                status={claim.status}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ======================================================
 // LEADERSHIP DASHBOARD
 // ======================================================

// Keep review tools mounted in closed native dialogs so counts remain live.
function PendingReviewPanel({id, title, active, onClose, children}) {
  const dialog = useRef(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (active && !d.open) {
      d.showModal();
      d.querySelector('.pact-review-modal-close')?.focus();
    } else if (!active && d.open) {
      d.close();
    }
  }, [active]);
  return (
    <dialog id={id} ref={dialog} className="pact-review-modal" aria-label={title}
      onCancel={event => {event.preventDefault(); onClose();}}
      onClick={event => {if (event.target === event.currentTarget) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}}>
      <div className="pact-review-modal-header">
        <button type="button" className="button button--secondary button--sm pact-review-modal-close" onClick={onClose}>Close</button>
      </div>
      <div className="pact-review-modal-content">{children}</div>
    </dialog>
  );
}

function Leadership({notify, role, ownMemberId}) {
  const [reviewTarget, setReviewTarget] = useState(null);
  const reviewTrigger = useRef(null);
  function closeReview() {
    setReviewTarget(null);
    requestAnimationFrame(() => reviewTrigger.current?.focus());
  }
  const canReviewRequests = ['admin', 'leader'].includes(role);
  useEffect(() => {setReviewTarget(null);}, [role]);
  const [accountPending, setAccountPending] = useState(null);
  const [trainingPending, setTrainingPending] = useState(null);
  const [profilePending, setProfilePending] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [approvalsReady, setApprovalsReady] = useState(false);
  const [approvalsError, setApprovalsError] = useState('');
  useEffect(() => {
    if (!db || !['admin','leader'].includes(role)) return;
    setApprovalsReady(false); setApprovalsError('');
    return onSnapshot(query(collection(db, 'participationClaims'), where('status', '==', 'pending')), snapshot => {
      setApprovals(snapshot.docs.map(item => ({id: item.id, ...item.data()})));
      setApprovalsReady(true); setApprovalsError('');
    }, error => {setApprovalsReady(false); setApprovalsError(error.message || 'Unable to load attendance requests.');});
  }, [role]);
  const [locationMemberId, setLocationMemberId] = useState('');
  const [newMemberFormTarget, setNewMemberFormTarget] = useState(null);
  function openLocationEditor(memberId) {
    setLocationMemberId(memberId);
    document.getElementById('pact-membership-map')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  async function verify(claim, status) {
    if (claim.submittedBy === auth?.currentUser?.uid && role !== 'admin') {
      notify('Only administrators may review their own requests.');
      return;
    }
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
          reviewedBy: auth.currentUser.uid,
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
      <h1 className={styles.dashboardTitle}>
        Leadership Dashboard
      </h1>


      {canReviewRequests && (
        <section id="pact-pending-actions" className={`${styles.panel} pact-pending-actions`} aria-labelledby="pact-pending-actions-title">
          <h2 id="pact-pending-actions-title">Pending Actions</h2>
          <div className="pact-pending-actions-grid">
            {[
              {label: 'Account Claim Requests', count: accountPending, target: 'pact-account-queue'},
              {label: 'Training Verifications', count: trainingPending, target: 'pact-training-queue'},
              {label: 'Attendance Requests', count: approvalsError ? 'error' : approvalsReady ? approvals.length : null, target: 'pact-attendance-queue'},
              {label: 'Profile Update Requests', count: profilePending, target: 'pact-profile-queue'},
            ].map(({label, count, target}) => (
              <button type="button" key={target} className={`pact-pending-action${typeof count === 'number' && count > 0 ? ' pact-pending-action--attention' : ''}`}
                aria-haspopup="dialog" onClick={event => {
                  reviewTrigger.current = event.currentTarget;
                  setReviewTarget(target);
                }}>
                <span className="pact-pending-action-label">{label}</span>
                <strong className="pact-pending-action-count" aria-live="polite">{typeof count === 'number' ? count : '—'}</strong>
                <span className="pact-pending-action-description">{count === 'error' ? 'Unable to load • Review requests' : count === null ? 'Loading requests…' : count === 0 ? 'No pending requests' : 'Review requests'} <svg className="pact-pending-action-open-icon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <LeaderboardPublisher role={role} />

      {role === 'admin' && <AuthenticationCardAdministration key={auth?.currentUser?.uid} uid={auth?.currentUser?.uid} role={role} />}


      {/* Account claim requests */}
      <PendingReviewPanel id="pact-account-queue" title="Account Claim Requests" active={canReviewRequests && reviewTarget === 'pact-account-queue'} onClose={closeReview}>
      <AccountApprovals role={role} onPendingCount={canReviewRequests ? setAccountPending : undefined} />
      </PendingReviewPanel>

      {/* Equipment and course verification queue */}
      <PendingReviewPanel id="pact-training-queue" title="Training Verifications" active={canReviewRequests && reviewTarget === 'pact-training-queue'} onClose={closeReview}>
        <TrainingReview role={role} onPendingCount={canReviewRequests ? setTrainingPending : undefined} />
      </PendingReviewPanel>

      {/* Profile update requests */}
      <PendingReviewPanel id="pact-profile-queue" title="Profile Update Requests" active={canReviewRequests && reviewTarget === 'pact-profile-queue'} onClose={closeReview}>
        <ProfileUpdateReview role={role} onPendingCount={canReviewRequests ? setProfilePending : undefined}/>
      </PendingReviewPanel>

      {/* Attendance verification */}
      <PendingReviewPanel id="pact-attendance-queue" title="Attendance Requests" active={canReviewRequests && reviewTarget === 'pact-attendance-queue'} onClose={closeReview}>
        <div className="pact-approval-heading">
  <h2>Pending Attendance Requests</h2>
  <span className="pact-approval-count" aria-label={approvalsReady ? `${approvals.length} pending requests` : "Pending requests unavailable"}>{approvalsReady ? approvals.length : "—"}</span>
</div>

        {approvalsError ? <p role="alert">{approvalsError}</p> : !approvalsReady ? <p>Loading attendance requests…</p> : approvals.length === 0 ? (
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
                    disabled={claim.submittedBy === auth?.currentUser?.uid && role !== 'admin'}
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
      </PendingReviewPanel>

      {/* Leadership-only membership map */}
<MemberRoster newMemberFormTarget={newMemberFormTarget} ownMemberId={ownMemberId}
  administrationContent={
    <>
      {role === "admin" && <div ref={setNewMemberFormTarget}/>}
      <PermissionsAdministration role={role}/>
    </>
  }
  role={role}
  onEditLocation={openLocationEditor}
  mapContent={
    <div
      id="pact-membership-map"
      style={{margin: '1.5rem 0'}}
    >
      <MembershipMap
        role={role}
        selectedMemberId={locationMemberId}
        onSelectedChange={setLocationMemberId}
      />
    </div>
  }
/>

    </section>
  );
}

// ======================================================
// WEEKLY NET CONTROL ATTENDANCE
// ======================================================

function NetControl({notify}) {
  const [mode, setMode] = useState('net');
  return (
    <section>
      <h1 className={styles.dashboardTitle}>Attendance Dashboard</h1>
      <p className="pact-attendance-help">Record and manage participation in PACT activities.</p>
      <div className="pact-attendance-categories" role="group" aria-label="Attendance category">
        <button type="button" aria-pressed={mode==='net'} className={`button button--${mode === 'net' ? 'primary' : 'secondary'}`} onClick={() => setMode('net')}>Weekly Training Nets</button>
        <button type="button" aria-pressed={mode==='group'} className={`button button--${mode === 'group' ? 'primary' : 'secondary'}`} onClick={() => setMode('group')}>Events, Meetings, &amp; Exercises</button>
      </div>
      <div hidden={mode !== 'net'}><NetAttendanceManager notify={notify} active={mode === 'net'} /></div>
      <div hidden={mode !== 'group'}>{mode === 'group' && <GroupAttendanceManager notify={notify} />}</div>
    </section>
  );
}
