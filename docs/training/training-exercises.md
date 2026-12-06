---
sidebar_position: 1
---

import useBaseUrl from '@docusaurus/useBaseUrl';
import { ClipboardList, Download } from 'lucide-react';

# Training Exercises

## Provo Prepared Emergency Communications Exercise

This exercise helps Provo neighborhoods practice how to communicate when normal systems such as cell service, internet, or power may be limited or unavailable.

<div className="pact-set-next">

  <div className="pact-set-next-header">
    Provo Prepared Exercise — April 2027
  </div>

  <div className="pact-set-next-body">

    <div className="pact-set-next-item">
      <span className="pact-set-next-label">Date</span>
      <strong>April 15, 2027</strong>
    </div>

    <div className="pact-set-next-item">
      <span className="pact-set-next-label">Time</span>
      <strong>6:00 PM – 8:00 PM MDT</strong>
    </div>

    <div className="pact-set-next-item">
      <span className="pact-set-next-label">Exercise Area</span>
      <strong>Provo City</strong>
    </div>

  </div>

</div>


<div style={{
  display: 'flex',
  justifyContent: 'center',
  margin: '1.5rem 0 2rem',
}}>

<a
  className="pact-primary-button"
  href="https://docs.google.com/spreadsheets/d/1hut9CB76hs7HBBM6pLG3woXVvUt5JGtQHcJ6A69yg9M/edit?usp=sharing"
>
  <ClipboardList
    size={18}
    strokeWidth={2}
    aria-hidden="true"
  />
  <span>SIGN UP FOR THE 2027 EXERCISE</span>
</a>

</div>


### Participation Requirements

Volunteers serving as radio operators must hold a current FCC amateur radio license and have a radio capable of transmitting/receiving on the 70cm band.

**You do not need an amateur radio license to participate in the exercise.** Volunteers without a license may serve as scribes or assist with door-to-door information gathering.

### Exercise Details

<div className="cert-progress">

  <div className="cert-card cert-blue">

    <div className="cert-card-header">
      Community Volunteers
    </div>

    <p style={{marginTop: '0.75rem'}}>
      <strong>6:00 PM – 7:30 PM</strong>
    </p>

    <p>
      Volunteers will go door-to-door and record the number of homes they contact. That information will then be brought to their Area Coordination Center (ACC).
    </p>

  </div>

  <div className="cert-arrow">→</div>

  <div className="cert-card cert-red">

    <div className="cert-card-header">
      ACC Radio Operators
    </div>

    <p style={{marginTop: '0.75rem'}}>
      <strong>7:00 PM – 8:00 PM</strong>
    </p>

    <p>
      ACC Radio Operators will receive reports from the volunteers, compile the information into an N-0 Form, and relay it to their District Radio Operator.
    </p>

  </div>

  <div className="cert-arrow">→</div>

  <div className="cert-card cert-red">

    <div className="cert-card-header">
      District Radio Operators
    </div>

    <p style={{marginTop: '0.75rem'}}>
      <strong>7:00 PM – 8:00 PM</strong>
    </p>

    <p>
      District Radio Operators will forward reports received from their district's ACCs to Net Control.
    </p>

  </div>

  <div className="cert-arrow">→</div>

  <div className="cert-card cert-red">

    <div className="cert-card-header">
      Net Control (Provo EOC)
    </div>

    <p style={{marginTop: '0.75rem'}}>
      <strong>8:00 PM</strong>
    </p>

    <p>
      Net Control will receive reports from the District Radio Operators and relay the information to the Provo City Emergency Operations Center (EOC).
    </p>

  </div>

</div>

In real emergencies, community members will gather at [**Area Coordination Centers (ACCs)**](/docs/operations/deployment#area-coordination-centers-accs) for neighborhood-level coordination and support. PACT operators assigned to an ACC play a critical role in maintaining communication between the community and the Provo City Emergency Operations Center (EOC).

During this exercise, PACT radio operators will be stationed at each of Provo’s nineteen ACCs. ACC operators will receive reports from the volunteers in their area and relay that information to their assigned District Radio Operator.

District Radio Operators are responsible for receiving reports from the ACCs within their district and relaying the information to Net Control at the Provo City EOC.

:::info DISTRICT OPERATORS
**District Operators will be assigned to an ACC and are responsible for consolidating reports from their assigned ACC as well as the other ACCs within their district.**
:::

:::tip DISTRICT OPERATORS
- **Check in with assigned ACCs at 7:00 PM to confirm they are ready to transmit.**
- **Report any ACC that does not check in to Net Control.**
:::

All reports from the community will be compiled and transmitted using the [**N-0 Form**](/docs/resources/forms).

### Communications Plan

ACC Radio Operators will transmit to their District Radio Operator using the district's designated frequency. Visit the [**Area Coordination Centers (ACCs)**](/docs/operations/deployment#area-coordination-centers-accs) chart to determine which district your ACC belongs to. District Radio Operators will contact Net Control on 439.800 MHz.

<div className="exercise-frequency-section">

  <div className="exercise-frequency-title">
    District Frequencies (ACC Operators to District Operator)
  </div>

  <div className="exercise-frequency-grid">

    <div className="exercise-frequency-card district-frequency-north">
      <div className="exercise-frequency-name">North District</div>
      <div className="exercise-frequency-value">
        <strong>439.850</strong>
      </div>
    </div>

    <div className="exercise-frequency-card district-frequency-east">
      <div className="exercise-frequency-name">East District</div>
      <div className="exercise-frequency-value">
        <strong>439.925</strong>
      </div>
    </div>

    <div className="exercise-frequency-card district-frequency-west">
      <div className="exercise-frequency-name">West District</div>
      <div className="exercise-frequency-value">
        <strong>439.825</strong>
      </div>
    </div>

    <div className="exercise-frequency-card district-frequency-northwest">
      <div className="exercise-frequency-name">Northwest District</div>
      <div className="exercise-frequency-value">
        <strong>439.875</strong>
      </div>
    </div>

    <div className="exercise-frequency-card district-frequency-central">
      <div className="exercise-frequency-name">Central District</div>
      <div className="exercise-frequency-value">
        <strong>439.000</strong>
      </div>
    </div>

  </div>

  <div className="exercise-frequency-note">
    These frequencies are for communication between ACC Radio Operators and the District Radio Operators. They should not be used by the volunteers knocking on doors.
  </div>

</div>

<div className="exercise-frequency-section">

  <div className="exercise-frequency-title">
    Net Control Frequency (District Operators to Net Control)
  </div>

  <div className="exercise-net-control-row">

    <div className="exercise-frequency-card exercise-net-control-card">
      <div className="exercise-frequency-name">Net Control</div>
      <div className="exercise-frequency-value">
        <strong>439.800</strong>
      </div>
    </div>

  </div>

</div>

<img
  src={useBaseUrl('/img/provo-prepared-exercise.png')}
  alt="Provo Prepared Exercise Communications Map"
  style={{
    width: '65%',
    maxWidth: '900px',
    display: 'block',
    margin: '1.5rem auto',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  }}
/>

<div style={{
  display: 'flex',
  justifyContent: 'center',
  margin: '1.5rem 0 2rem',
}}>

<a
  className="pact-primary-button"
  href={useBaseUrl('/files/provo-prepared-exercise.pdf')}
  download
>
  <Download
    size={18}
    strokeWidth={2}
    aria-hidden="true"
  />
  <span>DOWNLOAD PROVO PREPARED EXERCISE MAP</span>
</a>

</div>


---

:::info PROVO PREPARED
**Visit the Provo City website to learn more about the [Provo Prepared](https://www.provo.gov/1353/Provo-Prepared) initiative.**
:::

---

## Simulated Emergency Tests (SETs)

Simulated Emergency Tests (SETs) give PACT members an opportunity to practice [**activation**](/docs/operations/activation), [**deployment**](/docs/operations/deployment), and emergency communications procedures in a realistic field environment. Building on skills developed during [**weekly training nets**](/docs/training/weekly-training-net), these exercises provide hands-on experience operating radio equipment, coordinating with Net Control, and reporting information from locations throughout Provo.

<div className="pact-set-next">

  <div className="pact-set-next-header">
    Rising Waters SET — February 2027
  </div>

  <div className="pact-set-next-body">

    <div className="pact-set-next-item">
      <span className="pact-set-next-label">Date</span>
      <strong>February 20, 2027</strong>
    </div>

    <div className="pact-set-next-item">
      <span className="pact-set-next-label">Time</span>
      <strong>9:00 AM – 12:00 PM MST</strong>
    </div>

    <div className="pact-set-next-item">
      <span className="pact-set-next-label">Exercise Area</span>
      <strong>Provo River Corridor</strong>
    </div>

  </div>

</div>

### Exercise Scenarios

PACT rotates between four emergency scenarios. Select a scenario below to view additional information.

<div className="pact-join-faq">

  <details>
    <summary>Rising Waters — Flooding</summary>
    <div className="pact-join-faq-answer">

      <p>
        <strong>Rising Waters</strong> simulates flooding concerns along the Provo River. Following activation by the Provo City Emergency Operations Center (EOC), PACT members will deploy to assigned locations to assess simulated conditions and report their findings.
      </p>

      <p>
        Participants will receive individual deployment assignments and report simulated flooding conditions using the <a href="/docs/resources/forms">N-0 Form</a>.
      </p>

      <p>
        Once released by Net Control, members will return to the PACT communications trailer at Riverside Park to submit their completed N-0 Form, participate in a brief debriefing, and receive a participation prize.
      </p>

      <p>
        <strong>Exercise Safety:</strong> Participants must remain at safe, publicly accessible locations and avoid floodwater, ice, unstable riverbanks, and active emergency scenes. Do not enter the Provo River during the exercise.
      </p>

    </div>
  </details>

  <details>
    <summary>Advancing Flames — Wildfire</summary>
    <div className="pact-join-faq-answer">

      <p>
        <strong>Advancing Flames</strong> simulates a wildfire threatening neighborhoods along Provo's foothills. The scenario focuses on emergency communications, reporting changing conditions, and supporting situational awareness during a wildfire incident.
      </p>

      <p>
        <em>Exercise details will be announced when this SET is scheduled.</em>
      </p>

    </div>
  </details>

  <details>
    <summary>Shattered Ground — Earthquake</summary>
    <div className="pact-join-faq-answer">

      <p>
        <strong>Shattered Ground</strong> simulates a significant earthquake affecting locations throughout Provo. The scenario focuses on reporting infrastructure damage, disrupted utilities, and other emergency conditions across the city.
      </p>

      <p>
        <em>Exercise details will be announced when this SET is scheduled.</em>
      </p>

    </div>
  </details>

  <details>
    <summary>Broken Rails — Train Derailment</summary>
    <div className="pact-join-faq-answer">

      <p>
        <strong>Broken Rails</strong> simulates a train derailment involving hazardous materials at the Provo rail yard. The scenario focuses on emergency communications, reporting hazardous conditions, and supporting coordination during a transportation-related incident.
      </p>

      <p>
        <em>Exercise details will be announced when this SET is scheduled.</em>
      </p>

    </div>
  </details>

</div>

### Participation Requirements

All PACT members are encouraged to participate, regardless of experience level. Members transmitting on amateur radio frequencies must hold a current FCC amateur radio license or operate under the supervision of an appropriately licensed control operator in accordance with FCC regulations.

Participants should bring:

- A programmed amateur radio capable of operating on PACT frequencies
- Charged batteries and necessary radio accessories
- A printed [**N-0 Form**](/docs/resources/forms)
- A pen for recording assignments and observations
- Clothing appropriate for the weather conditions

Members are encouraged to familiarize themselves with their equipment before each exercise.

### Exercise Details

Participants will follow PACT's published [**Activation Procedures**](/docs/operations/activation) and [**Deployment Procedures**](/docs/operations/deployment) throughout each exercise.

Following activation, members will check in with Net Control and receive an individual deployment assignment. Each participant will travel to their assigned location, establish communications with the EOC, and transmit a report documenting simulated observations using the [**N-0 Form**](/docs/resources/forms).

Once released by Net Control, participants will follow the demobilization and check-out instructions established for that exercise.

### Communications Plan

Participants will check in and transmit incident reports directly to Net Control at the Provo City EOC using **439.800 MHz simplex**.

If direct communication is unsuccessful, participants should contact Net Control using the [**Provo City Repeater**](/docs/operations/frequency-allocation#provo-city-repeater) and follow further instructions.

Communications will follow PACT's established [**PACE Plan**](/docs/operations/frequency-allocation#pace-plan), which identifies primary, alternate, contingency, and emergency communications methods.
