---
sidebar_position: 1
---

import useBaseUrl from '@docusaurus/useBaseUrl';
import RepeaterJumpCards from '@site/src/components/JumpCards';
import FrequencyViewToggle from '@site/src/components/FrequencyViewToggle';
import RepeaterMapLink from '@site/src/components/RepeaterMapLink';
import { Download, ExternalLink } from 'lucide-react';


# Local Nets, Repeaters, & Frequencies

## PACT Standard Load

The PACT Standard Load is a baseline set of frequencies and repeater channels programmed into member radios to support interoperable communications during nets, deployments, and emergency operations. Maintaining a standardized radio configuration helps ensure operators can communicate efficiently and transition between assignments with minimal confusion.


<div style={{
  display: 'flex',
  justifyContent: 'center',
  margin: '1.5rem 0 2rem',
}}>
  <a
    className="button button--lg button--cta"
    href={useBaseUrl('/files/pact-standard-load.xlsx')}
    download
  >
    <Download
      size={18}
      strokeWidth={2}
      aria-hidden="true"
    />
    <span>Download PACT Standard Load (Ver 1.0)</span>
  </a>
</div>


---

<FrequencyViewToggle />

:::tip Frequency Display
**Operator View** shows the repeater output frequency and tone normally needed to use the repeater.
 
**Technical View** also shows the repeater input frequency. **Output (RX)** is the repeater output and the frequency your radio receives. **Input (TX)** is the repeater input and the frequency your radio transmits on.
:::

## Local Nets

<div className="net-frequency-table">

| Net | Day | Time | <span className="operator-only">Frequency (MHz)</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | CTCSS | Notes |
|---|---|---|---:|---:|---:|---|
| **UVARC Family Net** | Sunday | 3:30 PM | 146.7800 | 146.1800 | 100.0 | Also 448.2000 (-) and 224.5600 (-), both 100.0 Hz. |
| **UARC Information Net** | Sunday | 8:30 PM | 146.6200 | 146.0200 | None | Club news and announcements. |
| **UVARC Maker Net** | Monday | 7:00 PM | 146.7800 | 146.1800 | 100.0 | Also 448.2000 (-) and 224.5600 (-), both 100.0 Hz. |
| **Jackson Hole Net** | Monday | 8:00 PM | 146.7600 | 146.1600 | None | Listed by OARC and Noji. |
| **UVARC Ladies' Net** | Tuesday | 7:00 PM | 146.7800 | 146.1800 | 100.0 | Also 448.2000 (-) and 224.5600 (-), both 100.0 Hz. |
| **UCARES Simplex Net** | 2nd Tuesday | 9:00 PM | 147.3400 | 147.3400 | None | Simplex check-ins at start of weekly net; repeater disabled. |
| **UCARES Net** | Tuesday | 9:00 PM | 147.3400<br />145.2300<br />447.4000 | 147.9400<br />144.6300<br />442.4000 | 100.0<br />131.8<br />123.0 | Normally linked. Other repeaters may be linked as needed. |
| **76ers Social Net** | Wednesday | 7:00 PM | 146.7600 | 146.1600 | None | UARC social net. |
| **PACT Net** | Wednesday | 8:30 PM | 439.8000<br />448.5750 | 439.8000<br />443.5750 | —<br />123.0 | Simplex check-ins; switch to Provo City Repeater when directed. |
| **UVARC HF Net** | Wednesday | 9:00 PM | 28.3450<br />7.2200<br />3.9060 | 28.3450<br />7.2200<br />3.9060 | — | USB on 28.3450; LSB on 7.2200 and 3.9060. |
| **UVARC New Ham Net** | Thursday | 7:00 PM | 146.7800 | 146.1800 | 100.0 | Also 448.2000 (-) and 224.5600 (-), both 100.0 Hz. |
| **UVARC CERT Net** | 2nd & 4th Thursday | 8:00 PM | 146.7800 | 146.1800 | 100.0 | Also 448.2000 (-) and 224.5600 (-), both 100.0 Hz. |
| **BYUARC Net** | Thursday | 9:00 PM | 145.3300 | 144.7300 | 100.0 | Listed by Noji; current club schedule not independently confirmed. |
| **UVARC 6-meter Net** | Friday | 8:00 PM | 50.1400 | 50.1400 | — | USB. |
| **UVARC Family History Net** | Saturday | 8:00 PM | 146.7800 | 146.1800 | 100.0 | Also 448.2000 (-) and 224.5600 (-), both 100.0 Hz. |

</div>

## Local Repeaters
 
This page lists local and regional amateur radio repeaters using frequency coordination records, repeater operator documentation, and other available sources. Frequencies are organized by band to make the list easier to scan in the field.

:::note Repeater Information
Repeater configurations, operational status, and network connections are subject to change. Map links are provided where geographic information is available and sufficiently reliable. Verify current configurations and access restrictions with the repeater operator when necessary.
:::
 
<RepeaterJumpCards
  cards={[
    { id: 'six-meter-repeaters', title: '6-Meter', subtitle: '3 listings' },
    { id: 'two-meter-repeaters', title: '2-Meter', subtitle: '123 repeaters' },
    { id: 'one-twenty-five-meter-repeaters', title: '1.25-Meter', subtitle: '23 listings' },
    { id: 'seventy-cm-repeaters', title: '70-cm', subtitle: '207 repeaters' },
    { id: 'thirty-three-cm-repeaters', title: '33-cm', subtitle: '5 repeaters' },
    { id: 'twenty-three-cm-repeaters', title: '23-cm', subtitle: '8 repeaters' },
  ]}
/>
 
<style>{`
.repeater-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 1rem;
  margin: 1.5rem 0 2rem;
}
 
.repeater-summary-card {
  border: 1px solid var(--ifm-color-emphasis-300);
  border-left: 6px solid var(--ifm-color-primary);
  border-radius: 12px;
  padding: 1rem;
  background: var(--ifm-background-surface-color);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
 
  display: block;
  text-decoration: none;
  color: inherit;
  transition: all 0.15s ease;
}
 
.repeater-summary-card:hover {
  text-decoration: none;
  color: inherit;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
}
 
.repeater-summary-card strong {
  display: block;
  color: var(--ifm-color-primary-darkest);
  font-size: 1rem;
}
 
.repeater-summary-card span {
  display: block;
  margin-top: 0.25rem;
  color: var(--ifm-color-emphasis-700);
}
 
.repeater-section {
  scroll-margin-top: 90px;
  margin: 1rem 0;
  border: 1px solid var(--ifm-color-emphasis-300);
  border-radius: 12px;
  background: var(--ifm-background-surface-color);
  overflow: hidden;
}
 
.repeater-section summary {
  cursor: pointer;
  padding: 1rem 1.25rem;
  font-weight: 800;
  color: var(--ifm-color-primary-darkest);
  background: var(--ifm-color-emphasis-100);
}
 
.repeater-table-wrap {
  overflow-x: auto;
  padding: 0 1rem 1rem;
}
 
.repeater-table-wrap table {
  min-width: 900px;
  width: 100%;
}
 
.repeater-table-wrap th {
  white-space: nowrap;
}
 
.repeater-table-wrap td:nth-child(1),
.repeater-table-wrap td:nth-child(2),
.repeater-table-wrap td:nth-child(9) {
  font-family: monospace;
  white-space: nowrap;
}
`}</style>
 
<details id="six-meter-repeaters" className="repeater-section">
<summary>6-Meter Frequency Listings (3)</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Area | Site Name | Call | Sponsor | CTCSS | Links | Map |
|---:|---:|---|---|---|---|---|---:|---| :---: |
| 53.0100 | 52.0100 | Farmington | WasFrnt | Sheppard Peak | K7DAV | DCARC | 141.3 | — | <RepeaterMapLink frequency={"53.010"} input={"52.010"} system={"local"} name={"Sheppard Peak"} location={"Farmington"} callsign={"K7DAV"} /> |
| 53.1500 | 52.1500 | Salt Lake | WasFrnt | Farnsworth (FOX 13) | WA7VHF | UVHFS | 146.2 | 448.1500 | <RepeaterMapLink frequency={"53.150"} input={"52.150"} system={"local"} name={"Farnsworth (FOX 13)"} location={"Salt Lake"} callsign={"WA7VHF"} /> |
| 53.2100 | 52.2100 | Statewide | Statewide | Shared test pair | (Shared) | Non Prot | — | — | — |
 
</div>
</details>
 
<details id="two-meter-repeaters" className="repeater-section">
<summary>2-Meter Repeater List (123)</summary>
 


<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Area | Site Name | Call | Sponsor | CTCSS/DCS | Links | Map |
|---:|---:|---|---|---|---|---|---:|---| :---: |
| 145.1125 | 144.5125 | Ogden | Wasatch Front | Ogden Sheriff's Office | KE7EGG | — | — | — | <RepeaterMapLink frequency={"145.1125"} input={"144.5125"} system={"local"} name={"Ogden Sheriff's Office"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 145.1250 | 144.5250 | Salt Lake | Wasatch Front | Farnsworth Peak | WA7VHF | — | — | D-Star | — |
| 145.1375 | 144.5375 | Davis County | Wasatch Front | Bountiful Rifle Range | KF7ZNS | DCARES | — | D-Star | — |
| 145.1500 | 144.5500 | Smithfield | North | Smithfield Fire Station 40 | AC7O | BARC | — | D-STAR C (DV) | <RepeaterMapLink frequency={"145.1500"} input={"144.5500"} system={"local"} name={"Smithfield Fire Station 40"} location={"Smithfield"} callsign={"AC7O"} /> |
| 145.1500 | 144.5500 | Murray | Wasatch Front | IHC Hospital Murray | KO7SLC | — | — | D-Star | <RepeaterMapLink frequency={"145.150"} input={"144.550"} system={"local"} name={"IHC Hospital Murray"} location={"Murray"} callsign={"KO7SLC"} /> |
| 145.1500 | 144.5500 | Toquerville | Southwest | Hurricane Mesa | KF7YIX | Washington County | — | D-Star | <RepeaterMapLink frequency={"145.150"} input={"144.550"} system={"local"} name={"Hurricane Mesa"} location={"Toquerville"} callsign={"KF7YIX"} /> |
| 145.1500 | 144.5500 | Sterling | Central | Antelope Valley | K7BSK | — | — | D-Star | <RepeaterMapLink frequency={"145.150"} input={"144.550"} system={"local"} name={"Antelope Valley"} location={"Sterling"} callsign={"K7BSK"} /> |
| 145.1625 | 144.5625 | Morgan | Wasatch Front | Morgan Search & Rescue | KM7ARC | — | — | D-Star | <RepeaterMapLink frequency={"145.1625"} input={"144.5625"} system={"local"} name={"Morgan Search & Rescue"} location={"Morgan"} callsign={"KM7ARC"} /> |
| 145.1750 | 144.5750 | Sunnyside | Price | Bruin Peak | K7SDC | SDARC | — | SDARC | <RepeaterMapLink frequency={"145.175"} input={"144.575"} system={"local"} name={"Bruin Peak"} location={"Sunnyside"} callsign={"K7SDC"} /> |
| 145.1750 | 144.5750 | Tremonton | Wasatch Front | Riverside | N7RDS | NUTS | — | D-Star | <RepeaterMapLink frequency={"145.175"} input={"144.575"} system={"local"} name={"Riverside"} location={"Tremonton"} callsign={"N7RDS"} /> |
| 145.1900 | 144.5900 | Salt Lake | Wasatch Front | Intermountain Ridge | W6IHC | IHC | 123.0 | — | <RepeaterMapLink frequency={"145.190"} input={"144.590"} system={"local"} name={"Intermountain Ridge"} location={"Salt Lake"} callsign={"W6IHC"} /> |
| 145.2100 | 144.6100 | Sedgwick, ID | North | Sedgwick Peak | WA7FDR | UVHFS | 100.0 | 447.2250 | <RepeaterMapLink frequency={"145.2100"} input={"144.6100"} system={"intertie"} name={"Sedgwick Peak"} location={"Lava Hot Springs, ID"} callsign={"WA7FDR"} /> |
| 145.2300 | 144.6300 | Provo | Wasatch Front | Lake Mountain (North) | K7UCS | UCARES | 131.8 | — | <RepeaterMapLink frequency={"145.230"} input={"144.630"} system={"local"} name={"Lake Mountain (North)"} location={"Provo"} callsign={"K7UCS"} /> |
| 145.2500 | 144.6500 | Ogden | Wasatch Front | Weber State University | KD7FDH | WSUARC | 123.0 | — | <RepeaterMapLink frequency={"145.250"} input={"144.650"} system={"local"} name={"Weber State University"} location={"Ogden"} callsign={"KD7FDH"} /> |
| 145.2500 | 144.6500 | Sundance | Wasatch Front | Sundance | K7UVA | UVARC | 100.0 | — | <RepeaterMapLink frequency={"145.250"} input={"144.650"} system={"local"} name={"Sundance"} location={"Sundance"} callsign={"K7UVA"} /> |
| 145.2700 | 144.6700 | Brighton | Wasatch Front | Scotts Hill | K7JL | — | 100.0 | Intertie | <RepeaterMapLink frequency={"145.270"} input={"144.670"} system={"local"} name={"Scotts Hill"} location={"Brighton"} callsign={"K7JL"} /> |
| 145.2700 | 144.6700 | Burley, ID | Idaho Linked | Mt. Harrison | WA7FDR | — | 100.0 | — | <RepeaterMapLink frequency={"145.270"} input={"144.670"} system={"intertie"} name={"Mt. Harrison"} location={"Burley, ID"} callsign={"WA7FDR"} /> |
| 145.2700 | 144.6700 | Levan Peak | Wasatch Front | Levan Peak State Site | K7JL | — | 103.5 | Intertie | <RepeaterMapLink frequency={"145.270"} input={"144.670"} system={"local"} name={"Levan Peak State Site"} location={"Levan Peak"} callsign={"K7JL"} /> |
| 145.2900 | 144.6900 | Brigham City | Wasatch Front | Brigham City | K7UB | GSARC | 123.0 | 448.3000 | <RepeaterMapLink frequency={"145.290"} input={"144.690"} system={"local"} name={"Brigham City"} location={"Brigham City"} callsign={"K7UB"} /> |
| 145.2900 | 144.6900 | Sterling | Central | Antelope Valley | K7WWA | — | 131.8 | — | <RepeaterMapLink frequency={"145.290"} input={"144.690"} system={"local"} name={"Antelope Valley"} location={"Sterling"} callsign={"K7WWA"} /> |
| 145.3100 | 144.7100 | Red Spur | North | Red Spur | WA7KMF | BARC | 103.5 | 449.6250 | <RepeaterMapLink frequency={"145.310"} input={"144.710"} system={"local"} name={"Red Spur"} location={"Red Spur"} callsign={"WA7KMF"} /> |
| 145.3100 | 144.7100 | Scofield | Price | Ford Ridge | K7SDC | SDARC | 88.5 | 147.3200 | <RepeaterMapLink frequency={"145.310"} input={"144.710"} system={"local"} name={"Ford Ridge"} location={"Scofield"} callsign={"K7SDC"} /> |
| 145.3300 | 144.7300 | Provo | Wasatch Front | BYU Campus | N7BYU | BYU Amateur Radio Club | 100.0 | EchoLink E96806 | <RepeaterMapLink frequency={"145.330"} input={"144.730"} system={"local"} name={"BYU Campus"} location={"Provo"} callsign={"N7BYU"} /> |
| 145.3500 | 144.7500 | Bluffdale | Wasatch Front | Bluffdale | NM7P | UVHFS | 100.0 | — | <RepeaterMapLink frequency={"145.350"} input={"144.750"} system={"local"} name={"Bluffdale"} location={"Bluffdale"} callsign={"NM7P"} /> |
| 145.3500 | 144.7500 | Bryce Canyon | Southeast | Bryce Canyon | W6DZL | — | 123.0 | — | <RepeaterMapLink frequency={"145.350"} input={"144.750"} system={"local"} name={"Bryce Canyon"} location={"Bryce Canyon"} callsign={"W6DZL"} /> |
| 145.3500 | 144.7500 | Morgan | Wasatch Front | Morgan TV Site | WA7VHF | UVHFS | 100.0 | Intertie | <RepeaterMapLink frequency={"145.350"} input={"144.750"} system={"local"} name={"Morgan TV Site"} location={"Morgan"} callsign={"WA7VHF"} /> |
| 145.3700 | 144.7700 | Provo | Wasatch Front | Lake Mtn site | KG7QWU | — | 100.0 | — | <RepeaterMapLink frequency={"145.370"} input={"144.770"} system={"local"} name={"Lake Mtn site"} location={"Provo"} callsign={"KG7QWU"} /> |
| 145.3900 | 144.7900 | Vernon | West | Black Crook | W7EO | TCES | 100.0 | 146.9800 | <RepeaterMapLink frequency={"145.390"} input={"144.790"} system={"local"} name={"Black Crook"} location={"Vernon"} callsign={"W7EO"} /> |
| 145.4100 | 144.8100 | Provo | Wasatch Front | Mouth of Provo Canyon | K7UCS | UCARES | 100.0 | — | <RepeaterMapLink frequency={"145.410"} input={"144.810"} system={"local"} name={"Mouth of Provo Canyon"} location={"Provo"} callsign={"K7UCS"} /> |
| 145.4300 | 144.8300 | ATK Plant 3 | North | Blue Spring Hills | K7UB | GSARC | 123.0 | 448.3000 | <RepeaterMapLink frequency={"145.430"} input={"144.830"} system={"local"} name={"Thiokol Blue"} location={"ATK Plant 3"} callsign={"K7UB"} /> |
| 145.4500 | 144.8500 | Salt Lake | Wasatch Front | Butterfield Peak | WB7TSQ | ERC | 100.0 | — | <RepeaterMapLink frequency={"145.450"} input={"144.850"} system={"local"} name={"Butterfield Peak"} location={"Salt Lake"} callsign={"WB7TSQ"} /> |
| 145.4500 | 144.8500 | Toquerville | Southwest | Toquerville Cell site | W7DRC | — | 100.0 | 146.6400 | <RepeaterMapLink frequency={"145.450"} input={"144.850"} system={"local"} name={"Toquerville Cell site"} location={"Toquerville"} callsign={"W7DRC"} /> |
| 145.4700 | 144.8700 | Cedar City | Southwest | Cedar City | WV7H | — | — | — | <RepeaterMapLink frequency={"145.470"} input={"144.870"} system={"local"} name={"Cedar City"} location={"Cedar City"} callsign={"WV7H"} /> |
| 145.4700 | 144.8700 | Powder Mtn. | Wasatch Front | Powder Mtn. | KE7EGG | WCSO | 123.0 | — | <RepeaterMapLink frequency={"145.470"} input={"144.870"} system={"local"} name={"Powder Mtn."} location={"Powder Mtn."} callsign={"KE7EGG"} /> |
| 145.4700 | 144.8700 | Provo | Wasatch Front | Utah Valley Hospital | K7UCS | — | 100.0 | — | <RepeaterMapLink frequency={"145.470"} input={"144.870"} system={"local"} name={"Utah Valley Hospital"} location={"Provo"} callsign={"K7UCS"} /> |
| 145.4900 | 144.8900 | Myton | Northeast | Flat Top | W7BAR | W7BYU | 136.5 | 147.3200 | <RepeaterMapLink frequency={"145.490"} input={"144.890"} system={"local"} name={"Flat Top"} location={"Myton"} callsign={"W7BAR"} /> |
| 145.4900 | 144.8900 | Ogden | Wasatch Front | Promontory Point | K7JL | UVHFS | 100.0 | 147.1200 | <RepeaterMapLink frequency={"145.490"} input={"144.890"} system={"local"} name={"Promontory Point"} location={"Ogden"} callsign={"K7JL"} /> |
| 145.4900 | 144.8900 | St. George | Southwest | Utah Hill | W7DRC | DARC | 100.0 | 146.6400 | <RepeaterMapLink frequency={"145.490"} input={"144.890"} system={"local"} name={"Utah Hill"} location={"St. George"} callsign={"W7DRC"} /> |
| 146.6100 | 146.0100 | Monticello | Southeast | Abajo Peak | K7SDC | SDARC | 88.5 | 147.3200 / I3270  E64264 | <RepeaterMapLink frequency={"146.610"} input={"146.010"} system={"local"} name={"Abajo Peak"} location={"Monticello"} callsign={"K7SDC"} /> |
| 146.6200 | 146.0200 | Salt Lake | Wasatch Front | Farnsworth Peak KSL 5 | W7SP | UARC | — | 146.6200 | <RepeaterMapLink frequency={"146.620"} input={"146.020"} system={"local"} name={"Farnsworth Peak KSL 5"} location={"Salt Lake"} callsign={"W7SP"} /> |
| 146.6200 | 146.0200 | Brighton | Wasatch Front | Scott's Hill | W7SP | UARC | — | 146.6200 | <RepeaterMapLink frequency={"146.620"} input={"146.020"} system={"local"} name={"Scott's Hill"} location={"Brighton"} callsign={"W7SP"} /> |
| 146.6400 | 146.0400 | Logan | North | Cache Co. Sheriff's Office | WA7MXZ | BARC | 103.5 | — | <RepeaterMapLink frequency={"146.640"} input={"146.040"} system={"local"} name={"Cache Co. Sheriff's Office"} location={"Logan"} callsign={"WA7MXZ"} /> |
| 146.6400 | 146.0400 | Monroe | Central | Monroe Peak | W7JVN | — | 100.0 | 146.7200 | <RepeaterMapLink frequency={"146.640"} input={"146.040"} system={"local"} name={"Monroe Peak"} location={"Monroe"} callsign={"W7JVN"} /> |
| 146.6400 | 146.0400 | St George | Southwest | Webb Hill | W7DRC | Dixie ARC | 100.0 | 145.4900 | <RepeaterMapLink frequency={"146.640"} input={"146.040"} system={"local"} name={"St George"} location={"St George"} callsign={"W7DRC"} /> |
| 146.6600 | 146.0600 | Ephraim | Central | Horseshoe Flat | W7DHH | Skyline | 100.0 | 433.6500 / I3576 | <RepeaterMapLink frequency={"146.660"} input={"146.060"} system={"local"} name={"Horseshoe Flat"} location={"Ephraim"} callsign={"W7DHH"} /> |
| 146.6800 | 146.0800 | New Harmony | Southwest | Bumblebee | WA7VHF | — | 100.0 | — | <RepeaterMapLink frequency={"146.680"} input={"146.080"} system={"local"} name={"Bumblebee"} location={"New Harmony"} callsign={"WA7VHF"} /> |
| 146.7000 | 146.1000 | Salt Lake | Wasatch Front | Ensign Peak | KC7IIB | SLCOARES | 100.0 | — | <RepeaterMapLink frequency={"146.700"} input={"146.100"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"KC7IIB"} /> |
| 146.7200 | 146.1200 | Sterling | Central | Barton Peak | K7BSK | Skyline | 100.0 | 447.4500 / i3576 | <RepeaterMapLink frequency={"146.720"} input={"146.120"} system={"local"} name={"Barton Peak"} location={"Sterling"} callsign={"K7BSK"} /> |
| 146.7200 | 146.1200 | Logan | North | Mt Logan | WA7KMF | BARC | 103.5 | 449.6250 | <RepeaterMapLink frequency={"146.720"} input={"146.120"} system={"local"} name={"Mt Logan"} location={"Logan"} callsign={"WA7KMF"} /> |
| 146.7200 | 146.1200 | Glendale | Southwest | Spencer Bench | K7BSK | Skyline | 100.0 | 447.4500 / I3576 | <RepeaterMapLink frequency={"146.720"} input={"146.120"} system={"local"} name={"Spencer Bench"} location={"Glendale"} callsign={"K7BSK"} /> |
| 146.7400 | 146.1400 | Altamont | Northeast | Altamont | WB7CBS | — | 100.0 | — | <RepeaterMapLink frequency={"146.740"} input={"146.140"} system={"local"} name={"Altamont"} location={"Altamont"} callsign={"WB7CBS"} /> |
| 146.7400 | 146.1400 | Enterprise | Southwest | Flattop Mtn | KD7GEP | — | 100.0 | — | <RepeaterMapLink frequency={"146.740"} input={"146.140"} system={"local"} name={"Flattop Mtn"} location={"Enterprise"} callsign={"KD7GEP"} /> |
| 146.7400 | 146.1400 | Salt Lake City | Wasatch Front | Huntsman Center | N7CPR | — | 114.8 | 448.1000 | <RepeaterMapLink frequency={"146.740"} input={"146.140"} system={"local"} name={"Huntsman Center"} location={"Salt Lake City"} callsign={"N7CPR"} /> |
| 146.7600 | 146.1600 | Moab | Southeast | Bald Mesa | K7QEQ | — | 88.5 | 147.3200 | <RepeaterMapLink frequency={"146.760"} input={"146.160"} system={"local"} name={"Bald Mesa"} location={"Moab"} callsign={"K7QEQ"} /> |
| 146.7600 | 146.1600 | Cedar City | Southwest | Iron Mtn. | K7JH | — | 123.0 | — | <RepeaterMapLink frequency={"146.760"} input={"146.160"} system={"local"} name={"Iron Mtn."} location={"Cedar City"} callsign={"K7JH"} /> |
| 146.7600 | 146.1600 | Provo | Wasatch Front | Lake Mtn State site north end | W7SP | UARC | — | I3352 | <RepeaterMapLink frequency={"146.760"} input={"146.160"} system={"local"} name={"Lake Mtn State site north end"} location={"Provo"} callsign={"W7SP"} /> |
| 146.7800 | 146.1800 | Lehi | Wasatch Front | Lake Mtn North Enc | K7UVA | UVARC | 100.0 | 448.2000 / EchoLink 762028 | <RepeaterMapLink frequency={"146.780"} input={"146.180"} system={"local"} name={"Lake Mtn North Enc"} location={"Lehi"} callsign={"K7UVA"} /> |
| 146.8000 | 146.2000 | Cedar City | Southwest | Blowhard Mtn. | WV7H | — | 100.0 | 146.9400 | <RepeaterMapLink frequency={"146.800"} input={"146.200"} system={"local"} name={"Blowhard Mtn."} location={"Cedar City"} callsign={"WV7H"} /> |
| 146.8000 | 146.2000 | Mapleton | Wasatch Front | Mapleton | N6EZO | — | 100.0 | — | <RepeaterMapLink frequency={"146.800"} input={"146.200"} system={"local"} name={"Mapleton"} location={"Mapleton"} callsign={"N6EZO"} /> |
| 146.8200 | 146.2200 | Ogden | Wasatch Front | Marriott-Slaterville (site disputed) | W7SU | OARC | 123.0 | Inactive (OARC) | — |
| 146.8200 | 146.2200 | Spanish Fork | Wasatch Front | Teat Peak | K7UCS | — | 141.3 | — | <RepeaterMapLink frequency={"146.820"} input={"146.220"} system={"local"} name={"Teat Peak"} location={"Spanish Fork"} callsign={"K7UCS"} /> |
| 146.8200 | 146.2200 | St George | Southwest | Utah Hill | KD7GEP | DARC | 100.0 | 146.9400 | <RepeaterMapLink frequency={"146.820"} input={"146.220"} system={"local"} name={"Utah Hill"} location={"St George"} callsign={"KD7GEP"} /> |
| 146.8400 | 146.2400 | Salt Lake | Wasatch Front | Jordan Valley Hospital | N7PCE | SLCOARES | — | — | <RepeaterMapLink frequency={"146.840"} input={"146.240"} system={"local"} name={"Jordan Valley Hospital"} location={"Salt Lake"} callsign={"N7PCE"} /> |
| 146.8400 | 146.2400 | Richfield | Wasatch Front | Monroe Peak | WA7VHF | UVHFS | 100.0 | Intertie | <RepeaterMapLink frequency={"146.840"} input={"146.240"} system={"local"} name={"Monroe Peak"} location={"Richfield"} callsign={"WA7VHF"} /> |
| 146.8600 | 146.2600 | Monroe | Central | Monroe Peak | W7DHH | Skyline | 100.0 | 433.6500 / I3576 | <RepeaterMapLink frequency={"146.860"} input={"146.260"} system={"local"} name={"Monroe Peak"} location={"Monroe"} callsign={"W7DHH"} /> |
| 146.8800 | 146.2800 | Kanab | South | Kanab TV Site | W7NRC | — | 123.0 | — | <RepeaterMapLink frequency={"146.880"} input={"146.280"} system={"local"} name={"Kanab TV Site"} location={"Kanab"} callsign={"W7NRC"} /> |
| 146.8800 | 146.2800 | Salt Lake | Wasatch Front | Salt Lake Community College | KD0J | UVHFS | 88.5 | — | <RepeaterMapLink frequency={"146.880"} input={"146.280"} system={"local"} name={"Salt Lake Community College"} location={"Salt Lake"} callsign={"KD0J"} /> |
| 146.8800 | 146.2800 | Spring City | Central | Tullis Ranch Site | KC7LXX | — | 107.2 | — | <RepeaterMapLink frequency={"146.880"} input={"146.280"} system={"local"} name={"Tullis Ranch Site"} location={"Spring City"} callsign={"KC7LXX"} /> |
| 146.9000 | 146.3000 | Moab | Southeast | Moab | K7QEQ | — | 88.5 | 147.3200 | <RepeaterMapLink frequency={"146.900"} input={"146.300"} system={"local"} name={"Moab"} location={"Moab"} callsign={"K7QEQ"} /> |
| 146.9000 | 146.3000 | Ogden | Wasatch Front | Mt Ogden | KE7EGG | OARC | DCS 125 | — | <RepeaterMapLink frequency={"146.900"} input={"146.300"} system={"local"} name={"Mt Ogden"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 146.9100 | 146.3100 | St George | Southwest | Seegmiller | KD7GEP | — | 100.0 | — | <RepeaterMapLink frequency={"146.910"} input={"146.310"} system={"local"} name={"Seegmiller"} location={"St George"} callsign={"KD7GEP"} /> |
| 146.9200 | 146.3200 | Boulder | Southeast | Boulder | KE7ZDV | — | — | — | <RepeaterMapLink frequency={"146.920"} input={"146.320"} system={"local"} name={"Boulder"} location={"Boulder"} callsign={"KE7ZDV"} /> |
| 146.9200 | 146.3200 | Ogden | Wasatch Front | Promontory | KE7EGG | WCSO | 123.0 | 448.7750 | <RepeaterMapLink frequency={"146.920"} input={"146.320"} system={"local"} name={"Promontory"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 146.9200 | 146.3200 | Roosevelt | Northeast | Roosevelt | W7BYU | — | 136.5 | — | <RepeaterMapLink frequency={"146.920"} input={"146.320"} system={"local"} name={"Roosevelt"} location={"Roosevelt"} callsign={"W7BYU"} /> |
| 146.9400 | 146.3400 | Salt Lake | Wasatch Front | Farnsworth Peak Fox 13 | WA7VHF | UVHFS | 88.5 | — | <RepeaterMapLink frequency={"146.940"} input={"146.340"} system={"local"} name={"Farnsworth Peak Fox 13"} location={"Salt Lake"} callsign={"WA7VHF"} /> |
| 146.9400 | 146.3400 | Milford | Southwest | Frisco Peak | WR7AAA | — | 100.0 | Intertie | <RepeaterMapLink frequency={"146.940"} input={"146.340"} system={"local"} name={"Frisco Peak"} location={"Milford"} callsign={"WR7AAA"} /> |
| 146.9600 | 146.3600 | Page AZ | South | Navajo Mtn | W7WAC | — | 100.0 | 146.8000 | <RepeaterMapLink frequency={"146.960"} input={"146.360"} system={"local"} name={"Navajo Mtn"} location={"Page AZ"} callsign={"W7WAC"} /> |
| 146.9800 | 146.3800 | Tooele | West | Delle Peak (Black Mtn.) | W7EO | TCES | — | 145.3900 | <RepeaterMapLink frequency={"146.980"} input={"146.380"} system={"local"} name={"Delle Peak (Black Mtn.)"} location={"Tooele"} callsign={"W7EO"} /> |
| 146.9800 | 146.3800 | Cedar City | Southwest | Iron Mtn. | N7KM | — | 100.0 | — | <RepeaterMapLink frequency={"146.980"} input={"146.380"} system={"local"} name={"Iron Mtn."} location={"Cedar City"} callsign={"N7KM"} /> |
| 147.0200 | 147.6200 | Bear Lake | North | Bear Lake | K7OGM | K7JL | 100.0 | Intertie | <RepeaterMapLink frequency={"147.020"} input={"147.620"} system={"local"} name={"Bear Lake"} location={"Bear Lake"} callsign={"K7OGM"} /> |
| 147.0200 | 147.6200 | Saratoga Springs | Wasatch Front | Saratoga Springs | KG7QWU | — | 103.5 | 424.5500 | <RepeaterMapLink frequency={"147.020"} input={"147.620"} system={"local"} name={"Saratoga Springs"} location={"Saratoga Springs"} callsign={"KG7QWU"} /> |
| 147.0400 | 147.6400 | Antelope Is. | Wasatch Front | Frary Peak (Antelope Island) | K7DAV | DCARC | 123.0 | — | <RepeaterMapLink frequency={"147.040"} input={"147.640"} system={"local"} name={"Antelope Is."} location={"Antelope Is."} callsign={"K7DAV"} /> |
| 147.0400 | 147.6400 | Vernal | Northeast | Grizzley Ridge | W7BAR | BARC | 136.5 | 147.3200 | <RepeaterMapLink frequency={"147.040"} input={"147.640"} system={"local"} name={"Grizzley Ridge"} location={"Vernal"} callsign={"W7BAR"} /> |
| 147.0600 | 147.6600 | Cedar City | Southwest | Cedar City Hospital | N7AKK | — | — | E91510 | <RepeaterMapLink frequency={"147.060"} input={"147.660"} system={"local"} name={"Cedar City Hospital"} location={"Cedar City"} callsign={"N7AKK"} /> |
| 147.0600 | 147.6600 | Castledale | Price | Horn Mtn | K7SDC | SDARC | 88.5 | 147.3200 / I3270  E64264 | <RepeaterMapLink frequency={"147.060"} input={"147.660"} system={"local"} name={"Horn Mtn"} location={"Castledale"} callsign={"K7SDC"} /> |
| 147.0800 | 147.6800 | Scofield | Price | Boardinghouse Ridge | K7SDC | SDARC | 88.5 | 147.3200 / I3270  E64264 | <RepeaterMapLink frequency={"147.080"} input={"147.680"} system={"local"} name={"Boardinghouse Ridge"} location={"Scofield"} callsign={"K7SDC"} /> |
| 147.0800 | 147.6800 | Salt Lake | Wasatch Front | Lake Mtn | WX7Y | SDARC | 77.0 | 147.3200 / I3270  E64264 | <RepeaterMapLink frequency={"147.080"} input={"147.680"} system={"local"} name={"Lake Mtn"} location={"Salt Lake"} callsign={"WX7Y"} /> |
| 147.0800 | 147.6800 | Hanksville | Southeast | Mt. Ellen (Henry Mts.) | K7SDC | SDARC | 136.5 | 147.3200 / I3270  E64264 | <RepeaterMapLink frequency={"147.080"} input={"147.680"} system={"local"} name={"Mt. Ellen (Henry Mts.)"} location={"Hanksville"} callsign={"K7SDC"} /> |
| 147.1000 | 147.7000 | East Holden | Central | Beesting Peak | N7LS | Skyline | 100.0 | 433.6500 / I3576 | <RepeaterMapLink frequency={"147.100"} input={"147.700"} system={"local"} name={"Beesting Peak"} location={"East Holden"} callsign={"N7LS"} /> |
| 147.1000 | 147.7000 | Vernal | Northeast | Blue Mtn. | W7BAR | BARC | 136.5 | — | <RepeaterMapLink frequency={"147.100"} input={"147.700"} system={"local"} name={"Blue Mtn."} location={"Vernal"} callsign={"W7BAR"} /> |
| 147.1000 | 147.7000 | Morgan | Wasatch Front | Morgan TV site | KB7ZCL | Morgan Co. | 123.0 | — | <RepeaterMapLink frequency={"147.100"} input={"147.700"} system={"local"} name={"Morgan TV site"} location={"Morgan"} callsign={"KB7ZCL"} /> |
| 147.1200 | 147.7200 | Castledale | Price | Cedar Mtn | WX7Y | — | 100.0 | Intertie | <RepeaterMapLink frequency={"147.120"} input={"147.720"} system={"local"} name={"Cedar Mtn"} location={"Castledale"} callsign={"WX7Y"} /> |
| 147.1200 | 147.7200 | Salt Lake | Wasatch Front | Farnsworth Peak Fox 13 | K7JL | — | 100.0 | Intertie | <RepeaterMapLink frequency={"147.120"} input={"147.720"} system={"local"} name={"Farnsworth Peak Fox 13"} location={"Salt Lake"} callsign={"K7JL"} /> |
| 147.1200 | 147.7200 | Montpelier | North | Montpelier M hill | AG7BL | K7OGM | 123.0 | — | <RepeaterMapLink frequency={"147.120"} input={"147.720"} system={"local"} name={"Montpelier M hill"} location={"Montpelier"} callsign={"AG7BL"} /> |
| 147.1400 | 147.7400 | Salt Lake | Wasatch Front | Butterfield Peak | K7MLA | — | 127.3 | 147.2400 / I3215 | <RepeaterMapLink frequency={"147.140"} input={"147.740"} system={"local"} name={"Butterfield Peak"} location={"Salt Lake"} callsign={"K7MLA"} /> |
| 147.1400 | 147.7400 | Castledale | Price | Cedar Mtn | K7SDC | SDARC | 88.5 | 147.3200 / I3270  E64264 | <RepeaterMapLink frequency={"147.140"} input={"147.740"} system={"local"} name={"Cedar Mtn"} location={"Castledale"} callsign={"K7SDC"} /> |
| 147.1600 | 147.7600 | Salt Lake | Wasatch Front | Ensign Peak | K7XRD | — | 127.3 | — | <RepeaterMapLink frequency={"147.160"} input={"147.760"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"K7XRD"} /> |
| 147.1600 | 147.7600 | Panguitch | Southwest | Mt Dutton | KE7NZI | ERC | 100.0 | — | <RepeaterMapLink frequency={"147.160"} input={"147.760"} system={"local"} name={"Mt Dutton"} location={"Panguitch"} callsign={"KE7NZI"} /> |
| 147.1800 | 147.7800 | Snowbird | Wasatch Front | Hidden Peak | K7JL | — | 100.0 | Intertie | <RepeaterMapLink frequency={"147.180"} input={"147.780"} system={"local"} name={"Hidden Peak"} location={"Snowbird"} callsign={"K7JL"} /> |
| 147.2000 | 147.8000 | Tod's Junction | Central | Bryce Woodland | WA7VHF | UVHFS | 100.0 | Intertie | <RepeaterMapLink frequency={"147.200"} input={"147.800"} system={"local"} name={"Bryce Woodland"} location={"Tod's Junction"} callsign={"WA7VHF"} /> |
| 147.2000 | 147.8000 | Smithfield | North | Smithfield Fire Station 40 | AC7O | BARC | 103.5 | 146.7200 / I3381 A52787 | <RepeaterMapLink frequency={"147.2000"} input={"147.8000"} system={"local"} name={"Smithfield Fire Station 40"} location={"Smithfield"} callsign={"AC7O"} /> |
| 147.2000 | 147.8000 | Wendover | West | Wendover Peak | W7EO | TCES | 100.0 | 146.9800 | <RepeaterMapLink frequency={"147.200"} input={"147.800"} system={"local"} name={"Wendover Peak"} location={"Wendover"} callsign={"W7EO"} /> |
| 147.2000 | 147.8000 | Midway | Wasatch Front | Wilson Peak | N7ZOI | — | 88.5 | 449.5250 | <RepeaterMapLink frequency={"147.200"} input={"147.800"} system={"local"} name={"Wilson Peak"} location={"Midway"} callsign={"N7ZOI"} /> |
| 147.2000 | 147.8000 | Price | Price | Wood Hill | K7SDC | — | 88.5 | I3270  E64264 | <RepeaterMapLink frequency={"147.200"} input={"147.800"} system={"local"} name={"Wood Hill"} location={"Price"} callsign={"K7SDC"} /> |
| 147.2200 | 147.8200 | Riverside | North | Riverside West | K7UB | GSARC | 123.0 | — | <RepeaterMapLink frequency={"147.220"} input={"147.820"} system={"local"} name={"Riverside West"} location={"Riverside"} callsign={"K7UB"} /> |
| 147.2200 | 147.8200 | Eagle Mtn | Wasatch Front | Unity Pass | WE7MEC | Eagle Mtn | 151.4 | — | <RepeaterMapLink frequency={"147.220"} input={"147.820"} system={"local"} name={"Unity Pass"} location={"Eagle Mtn"} callsign={"WE7MEC"} /> |
| 147.2400 | 147.8400 | Logan | North | Logan | N7RRZ | — | 79.7 | 449.3250 | <RepeaterMapLink frequency={"147.240"} input={"147.840"} system={"local"} name={"Logan"} location={"Logan"} callsign={"N7RRZ"} /> |
| 147.2600 | 147.8600 | Duchesne | Northeast | Duchesne | N7PQD | BARC | — | — | <RepeaterMapLink frequency={"147.260"} input={"147.860"} system={"local"} name={"Duchesne"} location={"Duchesne"} callsign={"N7PQD"} /> |
| 147.2600 | 147.8600 | Hinckley | Southwest | Hinckley | N7WPF | — | — | — | <RepeaterMapLink frequency={"147.260"} input={"147.860"} system={"local"} name={"Hinckley"} location={"Hinckley"} callsign={"N7WPF"} /> |
| 147.2600 | 147.8600 | Ogden | Wasatch Front | Promontory | AC7O | BARC | 103.5 | 449.6250 | <RepeaterMapLink frequency={"147.260"} input={"147.860"} system={"local"} name={"Promontory"} location={"Ogden"} callsign={"AC7O"} /> |
| 147.2800 | 147.8800 | Provo | Wasatch Front | Lake Mtn Co site south end | K7UCS | UCARES | 141.3 | — | <RepeaterMapLink frequency={"147.280"} input={"147.880"} system={"local"} name={"Lake Mtn Co site south end"} location={"Provo"} callsign={"K7UCS"} /> |
| 147.2800 | 147.8800 | St George | Southwest | Utah Hill | KF7KGN | — | — | P25 | <RepeaterMapLink frequency={"147.280"} input={"147.880"} system={"local"} name={"Utah Hill"} location={"St George"} callsign={"KF7KGN"} /> |
| 147.3000 | 147.9000 | North Salt Lake | Wasatch Front | North Salt Lake South Plant | K7DAV | DCARC | 123.0 | — | <RepeaterMapLink frequency={"147.3000"} input={"147.9000"} system={"local"} name={"North Salt Lake South Plant"} location={"North Salt Lake"} callsign={"K7DAV"} /> |
| 147.3000 | 147.9000 | Tooele | Wasatch Front | South Mountain | W7EO | TCES | 100.0 | — | <RepeaterMapLink frequency={"147.300"} input={"147.900"} system={"local"} name={"South Mountain"} location={"Tooele"} callsign={"W7EO"} /> |
| 147.3200 | 147.9200 | Sunnyside | Price | Bruin Peak | K7SDC | SDARC | 88.5 | SDARC / I3270  E64264 | <RepeaterMapLink frequency={"147.320"} input={"147.920"} system={"local"} name={"Bruin Peak"} location={"Sunnyside"} callsign={"K7SDC"} /> |
| 147.3200 | 147.9200 | Logan | North | KA7FAP QTH | KA7FAP | — | 88.5 | — | <RepeaterMapLink frequency={"147.320"} input={"147.920"} system={"local"} name={"KA7FAP QTH"} location={"Logan"} callsign={"KA7FAP"} /> |
| 147.3400 | 147.9400 | Tabiona | Northeast | Tabby Mtn | KG7DSO | — | 136.5 | 147.1000 | <RepeaterMapLink frequency={"147.340"} input={"147.940"} system={"local"} name={"Tabby Mtn"} location={"Tabiona"} callsign={"KG7DSO"} /> |
| 147.3400 | 147.9400 | Payson | Wasatch Front | West Mtn. | K7UCS | UCARES | 100.0 | — | <RepeaterMapLink frequency={"147.340"} input={"147.940"} system={"local"} name={"West Mtn."} location={"Payson"} callsign={"K7UCS"} /> |
| 147.3600 | 147.9600 | Kanab | South | Kanab | WI7M | — | — | E216167 | <RepeaterMapLink frequency={"147.360"} input={"147.960"} system={"local"} name={"Kanab"} location={"Kanab"} callsign={"WI7M"} /> |
| 147.3600 | 147.9600 | Coalville | Wasatch Front | Lewis Peak | WA7GIE | — | 100.0 | — | <RepeaterMapLink frequency={"147.360"} input={"147.960"} system={"local"} name={"Lewis Peak"} location={"Coalville"} callsign={"WA7GIE"} /> |
| 147.3800 | 147.9800 | Montpelier | North | Bear Lake | AC7TJ | — | 100.0 | — | <RepeaterMapLink frequency={"147.380"} input={"147.980"} system={"local"} name={"Bear Lake"} location={"Montpelier"} callsign={"AC7TJ"} /> |
| 147.3800 | 147.9800 | Park Valley | Northwest | Dunn Peak | K7UB | GSARC | 123.0 | — | <RepeaterMapLink frequency={"147.380"} input={"147.980"} system={"local"} name={"Dunn Peak"} location={"Park Valley"} callsign={"K7UB"} /> |
| 147.4000 | 147.4000 | Payson | Wasatch Front | Payson | NV7V | — | — | Simplex repeater; status unverified | <RepeaterMapLink frequency={"147.400"} input={"147.400"} system={"local"} name={"Payson"} location={"Payson"} callsign={"NV7V"} /> |
 
</div>
</details>
 
<details id="one-twenty-five-meter-repeaters" className="repeater-section">
<summary>1.25-Meter Frequency Listings (23)</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Area | Site Name | Call | Sponsor | CTCSS | Links | Map |
|---:|---:|---|---|---|---|---|---:|---| :---: |
| 223.4000 | 223.4000 | Payson | WasFrnt | Payson | NV7V | — | — | Simplex; reported off-air | — |
| 223.8800 | 222.2800 | Pleasant Grove | WasFrnt | Pleasant Grove | KB7YOT | — | 167.9 | — | <RepeaterMapLink frequency={"223.880"} input={"222.280"} system={"local"} name={"Pleasant Grove"} location={"Pleasant Grove"} callsign={"KB7YOT"} /> |
| 223.9200 | 222.3200 | Ephraim | Central | Skyline Drive | WX7Y | — | 88.5 | — | <RepeaterMapLink frequency={"223.920"} input={"222.320"} system={"local"} name={"Skyline Drive"} location={"Ephraim"} callsign={"WX7Y"} /> |
| 223.9400 | 222.3400 | Monticello | Southeast | Abajo Peak | K7QEQ | GMRA | — | Restricted access (reported) | <RepeaterMapLink frequency={"223.940"} input={"222.340"} system={"local"} name={"Abajo Peak"} location={"Monticello"} callsign={"K7QEQ"} /> |
| 223.9600 | 222.3600 | Murray | WasFrnt | Murray | N7MRY | MARC | 103.5 | — | <RepeaterMapLink frequency={"223.960"} input={"222.360"} system={"local"} name={"Murray"} location={"Murray"} callsign={"N7MRY"} /> |
| 224.0800 | 222.4800 | Salt Lake City | Wasatch Front | North Point | KA7EGC | — | 136.5 | — | <RepeaterMapLink frequency={"224.080"} input={"222.480"} system={"local"} name={"North Point"} location={"Salt Lake City"} callsign={"KA7EGC"} /> |
| 224.4200 | 222.8200 | American Fork | WasFrnt | Lake Mountain (North FM Site) | W7WJC | UCRC | 156.7 | Reported off-air; alternate tone 127.3 Hz unverified | <RepeaterMapLink frequency={"224.420"} input={"222.820"} system={"local"} name={"Lake Mountain (North FM Site)"} location={"American Fork"} callsign={"W7WJC"} /> |
| 224.5400 | 222.9400 | South Jordan | WasFrnt | South Jordan | W7RLR | — | 103.5 | — | <RepeaterMapLink frequency={"224.540"} input={"222.940"} system={"local"} name={"South Jordan"} location={"South Jordan"} callsign={"W7RLR"} /> |
| 224.5600 | 222.9600 | Lehi | WasFrnt | Lake Mountain (North) | K7UVA | UVARC | 100.0 | 448.2000 | <RepeaterMapLink frequency={"224.560"} input={"222.960"} system={"local"} name={"Lake Mountain (North)"} location={"Lehi"} callsign={"K7UVA"} /> |
| 224.6000 | 223.0000 | Draper | WasFrnt | Draper | W7RLR | UHDARC | 103.5 | — | <RepeaterMapLink frequency={"224.600"} input={"223.000"} system={"local"} name={"Draper"} location={"Draper"} callsign={"W7RLR"} /> |
| 224.6400 | 223.0400 | Sandy | WasFrnt | KA7EGC QTH | KA7EGC | — | 156.7 | — | <RepeaterMapLink frequency={"224.640"} input={"223.040"} system={"local"} name={"KA7EGC QTH"} location={"Sandy"} callsign={"KA7EGC"} /> |
| 224.6600 | 223.0600 | South Jordan | WasFrnt | South Jordan | KA7EGC | — | 156.7 | — | <RepeaterMapLink frequency={"224.660"} input={"223.060"} system={"local"} name={"South Jordan"} location={"South Jordan"} callsign={"KA7EGC"} /> |
| 224.7000 | 223.1000 | Provo | WasFrnt | Lake Mountain | KE7AU | — | 107.2 | Reported off-air | <RepeaterMapLink frequency={"224.700"} input={"223.100"} system={"local"} name={"Lake Mountain"} location={"Provo"} callsign={"KE7AU"} /> |
| 224.7400 | 223.1400 | Ivins | Southwest | Ivins QTH | KF7KGN | — | 100.0 | — | <RepeaterMapLink frequency={"224.740"} input={"223.140"} system={"local"} name={"Ivins QTH"} location={"Ivins"} callsign={"KF7KGN"} /> |
| 224.7400 | 223.1400 | Lehi | WasFrnt | Lehi QTH | KF7KGN | — | 100.0 | — | <RepeaterMapLink frequency={"224.740"} input={"223.140"} system={"local"} name={"Lehi QTH"} location={"Lehi"} callsign={"KF7KGN"} /> |
| 224.7800 | 223.1800 | Salt Lake City | WasFrnt | Jordan Valley Hospital | KD0J | — | 100.0 | — | <RepeaterMapLink frequency={"224.780"} input={"223.180"} system={"local"} name={"Jordan Valley Hospital"} location={"Salt Lake City"} callsign={"KD0J"} /> |
| 224.8200 | 223.2200 | Salt Lake City | WasFrnt | Ensign Peak | WB6CDN | IREAN | 167.9 | IREAN | <RepeaterMapLink frequency={"224.820"} input={"223.220"} system={"local"} name={"Ensign Peak"} location={"Salt Lake City"} callsign={"WB6CDN"} /> |
| 224.8600 | 223.2600 | Statewide | Statewide | Shared test pair | (Shared) | Non Prot | — | — | — |
| 224.8800 | 223.2800 | Orem | WasFrnt | Orem (N7IMF QTH) | N7IMF | UHDARC | 156.7 | Restricted access (reported) | <RepeaterMapLink frequency={"224.880"} input={"223.280"} system={"local"} name={"Orem (N7IMF QTH)"} location={"Orem"} callsign={"N7IMF"} /> |
| 224.9000 | 223.3000 | South Jordan | WasFrnt | South Jordan | KA7EGC | UHDARC | 156.7 | — | <RepeaterMapLink frequency={"224.900"} input={"223.300"} system={"local"} name={"South Jordan"} location={"South Jordan"} callsign={"KA7EGC"} /> |
| 224.9000 | 223.3000 | St. George | Southwest | Utah Hill | KF7KGN | — | 136.5 | — | <RepeaterMapLink frequency={"224.9000"} input={"223.3000"} system={"local"} name={"Utah Hill"} location={"St. George"} callsign={"KF7KGN"} /> |
| 224.9600 | 223.3600 | Syracuse | WasFrnt | Syracuse | NJ7J | — | — | — | <RepeaterMapLink frequency={"224.960"} input={"223.360"} system={"local"} name={"Syracuse"} location={"Syracuse"} callsign={"NJ7J"} /> |
| 224.9800 | 223.3800 | Scofield | Price | Boardinghouse Ridge | WX7Y | SDARC | 88.5 | — | <RepeaterMapLink frequency={"224.980"} input={"223.380"} system={"local"} name={"Boardinghouse Ridge"} location={"Scofield"} callsign={"WX7Y"} /> |
 
</div>
</details>
 
<details id="seventy-cm-repeaters" className="repeater-section">
<summary>70-cm Repeater List (207)</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Area | Site Name | Call | Sponsor | CTCSS | Links | Map |
|---:|---:|---|---|---|---|---|---|---| :---: |
| 433.6000 | 423.6000 | Nelson Peak | WasFrnt | Nelson Peak | WA7GIE | — | 100.0 | I5670 | <RepeaterMapLink frequency={"433.6000"} input={"423.6000"} system={"local"} name={"Nelson Peak"} location={"Nelson Peak"} callsign={"WA7GIE"} /> |
| 445.0875 | 440.0875 | Riverton | WasFrnt | KK7GKG | KK7GKG | — | — | DMR / NXDN / P25 / Fusion | <RepeaterMapLink frequency={"445.0875"} input={"440.0875"} system={"local"} name={"KK7GKG"} location={"Riverton"} callsign={"KK7GKG"} /> |
| 445.8250 | 440.8250 | Brigham City | WasFrnt | Box Elder County | W7DEE | Box Elder Co | 100.0 | — | <RepeaterMapLink frequency={"445.825"} input={"440.825"} system={"local"} name={"Box Elder County"} location={"Brigham City"} callsign={"W7DEE"} /> |
| 445.9250 | 440.9250 | Brigham City | WasFrnt | Box Elder County | W7DEE | Box Elder Co | 100.0 | — | <RepeaterMapLink frequency={"445.925"} input={"440.925"} system={"local"} name={"Box Elder County"} location={"Brigham City"} callsign={"W7DEE"} /> |
| 446.2500 | 441.2500 | Herriman | WasFrnt | Herriman High School | N7HRC | — | 100.0 | — | <RepeaterMapLink frequency={"446.250"} input={"441.250"} system={"local"} name={"Herriman High School"} location={"Herriman"} callsign={"N7HRC"} /> |
| 446.3750 | 441.3750 | Cedar Valley | WasFrnt | Cedar Valley | — | Lehi ARC | 100.0 | AllStar 48518 | <RepeaterMapLink frequency={"446.3750"} input={"441.3750"} system={"local"} name={"Cedar Valley"} location={"Cedar Valley"} callsign={""} /> |
| 446.6000 | 441.6000 | Saratoga Springs | WasFrnt | Saratoga Springs | WB7TUJ | — | 77.0 | — | <RepeaterMapLink frequency={"446.600"} input={"441.600"} system={"local"} name={"Saratoga Springs"} location={"Saratoga Springs"} callsign={"WB7TUJ"} /> |
| 446.7000 | 441.7000 | Bluffdale | WasFrnt | Williams Peak | KG7NFE | — | 100.0 | — | <RepeaterMapLink frequency={"446.700"} input={"441.700"} system={"local"} name={"Williams Peak"} location={"Bluffdale"} callsign={"KG7NFE"} /> |
| 446.7500 | 441.7500 | Eagle Mountain | WasFrnt | Eagle Mountain | KG7QWU | Lehi ARC | 100.0 | — | <RepeaterMapLink frequency={"446.7500"} input={"441.7500"} system={"local"} name={"Eagle Mountain"} location={"Eagle Mountain"} callsign={"KG7QWU"} /> |
| 446.7750 | 441.7750 | Ivins | WasFrnt | Ivins QTH | KF7KGN | — | 100.0 | — | <RepeaterMapLink frequency={"446.775"} input={"441.775"} system={"local"} name={"Ivins QTH"} location={"Ivins"} callsign={"KF7KGN"} /> |
| 446.7750 | 441.7750 | Point of the Mountain | WasFrnt | Point of the Mountain | KF7KGN | — | 100.0 | — | <RepeaterMapLink frequency={"446.775"} input={"441.775"} system={"local"} name={"Point of the Mountain"} location={"Point of the Mountain"} callsign={"KF7KGN"} /> |
| 446.9500 | 441.9500 | Highland | WasFrnt | Highland Fire Station | K7BUZ | — | 100.0 | — | <RepeaterMapLink frequency={"446.950"} input={"441.950"} system={"local"} name={"Highland Fire Station"} location={"Highland"} callsign={"K7BUZ"} /> |
| 447.0000 | 442.0000 | Draper | WasFrnt | Draper | KE7QGT | — | 88.5 | — | <RepeaterMapLink frequency={"447.000"} input={"442.000"} system={"local"} name={"Draper"} location={"Draper"} callsign={"KE7QGT"} /> |
| 447.0000 | 442.0000 | Logan | North | Mount Pisgah | NU7TS | DMR-Utah | — | DMR CC1 | <RepeaterMapLink frequency={"447.0000"} input={"442.0000"} system={"local"} name={"Mount Pisgah"} location={"Logan"} callsign={"NU7TS"} /> |
| 447.0000 | 442.0000 | Payson | WasFrnt | Payson | NV7V | — | 100.0 | — | <RepeaterMapLink frequency={"447.0000"} input={"442.0000"} system={"local"} name={"Payson"} location={"Payson"} callsign={"NV7V"} /> |
| 447.0250 | 442.0250 | Helper | Price | Star Point | K7SDC | N7TAG | 88.5 | — | <RepeaterMapLink frequency={"447.025"} input={"442.025"} system={"local"} name={"Star Point"} location={"Helper"} callsign={"K7SDC"} /> |
| 447.0250 | 442.0250 | Salt Lake | WasFrnt | W0HU QTH | W0HU | — | 100.0 | — | <RepeaterMapLink frequency={"447.025"} input={"442.025"} system={"local"} name={"W0HU QTH"} location={"Salt Lake"} callsign={"W0HU"} /> |
| 447.0500 | 442.0500 | Layton | WasFrnt | AH2S QTH | AH2S | — | 114.8 | — | <RepeaterMapLink frequency={"447.050"} input={"442.050"} system={"local"} name={"AH2S QTH"} location={"Layton"} callsign={"AH2S"} /> |
| 447.0500 | 442.0500 | Saratoga Springs | WasFrnt | KC7WSU QTH | KC7WST | DMR-Utah | 100.0 | I3205 | <RepeaterMapLink frequency={"447.050"} input={"442.050"} system={"local"} name={"KC7WSU QTH"} location={"Saratoga Springs"} callsign={"KC7WST"} /> |
| 447.0500 | 442.0500 | Veyo | Southwest | KB6KKW QTH | KB6KKW | — | — | — | <RepeaterMapLink frequency={"447.050"} input={"442.050"} system={"local"} name={"KB6KKW QTH"} location={"Veyo"} callsign={"KB6KKW"} /> |
| 447.0750 | 442.0750 | Woodland Hills | WasFrnt | Salem | N7FQ | — | 131.8 | — | <RepeaterMapLink frequency={"447.075"} input={"442.075"} system={"local"} name={"Salem"} location={"Woodland Hills"} callsign={"N7FQ"} /> |
| 447.0750 | 442.0750 | West Point | WasFrnt | West Point City Bldg | NA7RF | — | DCS 051 | E401462 | <RepeaterMapLink frequency={"447.075"} input={"442.075"} system={"local"} name={"West Point City Bldg"} location={"West Point"} callsign={"NA7RF"} /> |
| 447.1000 | 442.1000 | Draper | WasFrnt | Sun Crest Fire Station #122 | KG7EGM | DHRA | 100.0 | — | <RepeaterMapLink frequency={"447.100"} input={"442.100"} system={"local"} name={"Sun Crest Fire Station #122"} location={"Draper"} callsign={"KG7EGM"} /> |
| 447.1000 | 442.1000 | Monticello | Southeast | Abajo Peak | N0NHJ | GMRA | 107.2 | GMRA | <RepeaterMapLink frequency={"447.100"} input={"442.100"} system={"local"} name={"Abajo Peak"} location={"Monticello"} callsign={"N0NHJ"} /> |
| 447.1250 | 442.1250 | Cedar Mtn | Price | Cedar Mtn | K7YI | — | 100.0 | Cactus | <RepeaterMapLink frequency={"447.125"} input={"442.125"} system={"local"} name={"Cedar Mtn"} location={"Cedar Mtn"} callsign={"K7YI"} /> |
| 447.1250 | 442.1250 | Spanish Fork | WasFrnt | Utah County Sheriff's Office EOC | — | UCARES | 100.0 | Relocation announced May 2025; callsign / status unconfirmed | — |
| 447.1250 | 442.1250 | Riverside | WasFrnt | Riverside | NU7TS | DMR-Utah | — | — | <RepeaterMapLink frequency={"447.125"} input={"442.125"} system={"local"} name={"Riverside"} location={"Riverside"} callsign={"NU7TS"} /> |
| 447.1500 | 442.1500 | Clearfield | WasFrnt | Clearfield | KR7K | — | 114.8 | — | <RepeaterMapLink frequency={"447.150"} input={"442.150"} system={"local"} name={"Clearfield"} location={"Clearfield"} callsign={"KR7K"} /> |
| 447.1500 | 442.1500 | Salina | Central | Salina Canyon | KD7YE | WB7REL | — | — | <RepeaterMapLink frequency={"447.150"} input={"442.150"} system={"local"} name={"Salina Canyon"} location={"Salina"} callsign={"KD7YE"} /> |
| 447.1750 | 442.1750 | Salt Lake | WasFrnt | Salt Lake | W7SAR | — | — | — | <RepeaterMapLink frequency={"447.175"} input={"442.175"} system={"local"} name={"Salt Lake"} location={"Salt Lake"} callsign={"W7SAR"} /> |
| 447.2000 | 442.2000 | Antelope Is. | WasFrnt | Antelope Is. | K7DAV | DCARC | 127.3 | FM / Fusion | <RepeaterMapLink frequency={"447.200"} input={"442.200"} system={"local"} name={"Antelope Is."} location={"Antelope Is."} callsign={"K7DAV"} /> |
| 447.2250 | 442.2250 | Malad | WasFrnt | Malad Radio Site | WA7VHF | UVHFS | 100.0 | — | <RepeaterMapLink frequency={"447.225"} input={"442.225"} system={"local"} name={"Malad Radio Site"} location={"Malad"} callsign={"WA7VHF"} /> |
| 447.2500 | 442.2500 | Salt Lake | WasFrnt | Intermountain Medical Center | KF7JBA | — | 100.0 | — | <RepeaterMapLink frequency={"447.250"} input={"442.250"} system={"local"} name={"Intermountain Medical Center"} location={"Salt Lake"} callsign={"KF7JBA"} /> |
| 447.2500 | 442.2500 | Malad, ID | North | 4000 W Samaria Rd | K7RCN | — | 77.0 | — | — |
| 447.2750 | 442.2750 | Orem | WasFrnt | Timpanogos Hospital 750 W 800 N | K7UCS | UCARES | 100.0 | — | <RepeaterMapLink frequency={"447.2750"} input={"442.2750"} system={"local"} name={"Timpanogos Hospital 750 W 800 N"} location={"Orem"} callsign={"K7UCS"} /> |
| 447.3000 | 442.3000 | Woodland Hills | WasFrnt | Woodland Hills | WB7RPF | — | 77.0 | — | <RepeaterMapLink frequency={"447.300"} input={"442.300"} system={"local"} name={"Woodland Hills"} location={"Woodland Hills"} callsign={"WB7RPF"} /> |
| 447.3000 | 442.3000 | Tooele | WasFrnt | Tooele QTH | K7BU | — | 100.0 | — | <RepeaterMapLink frequency={"447.300"} input={"442.300"} system={"local"} name={"Tooele QTH"} location={"Tooele"} callsign={"K7BU"} /> |
| 447.3250 | 442.3250 | Springville | WasFrnt | Springville | N7KYY | — | 114.8 | — | <RepeaterMapLink frequency={"447.325"} input={"442.325"} system={"local"} name={"Springville"} location={"Springville"} callsign={"N7KYY"} /> |
| 447.3500 | 442.3500 | Promontory | WasFrnt | Promontory | WA7KMF | — | — | DMR CC1 | <RepeaterMapLink frequency={"447.350"} input={"442.350"} system={"local"} name={"Promontory"} location={"Promontory"} callsign={"WA7KMF"} /> |
| 447.3500 | 442.3500 | Gunnison | Central | N7RVS QTH | N7RVS | — | 88.5 | — | <RepeaterMapLink frequency={"447.350"} input={"442.350"} system={"local"} name={"N7RVS QTH"} location={"Gunnison"} callsign={"N7RVS"} /> |
| 447.3500 | 442.3500 | St. George | Southwest | W7CRC QTH | W7CRC | — | — | DMR | <RepeaterMapLink frequency={"447.350"} input={"442.350"} system={"local"} name={"W7CRC QTH"} location={"St. George"} callsign={"W7CRC"} /> |
| 447.3625 | 442.3625 | Tooele | WasFrnt | N6RBV | N6RBV | — | — | — | <RepeaterMapLink frequency={"447.3625"} input={"442.3625"} system={"local"} name={"N6RBV"} location={"Tooele"} callsign={"N6RBV"} /> |
| 447.3750 | 442.3750 | Bountiful | WasFrnt | AC7H QTH | K7BBR | — | — | DMR | <RepeaterMapLink frequency={"447.375"} input={"442.375"} system={"local"} name={"AC7H QTH"} location={"Bountiful"} callsign={"K7BBR"} /> |
| 447.3750 | 442.3750 | Logan | North | 1990 Canyon Ridge Drive | AC7JT | NUTS | — | — | <RepeaterMapLink frequency={"447.375"} input={"442.375"} system={"local"} name={"1990 Canyon Ridge Drive"} location={"Logan"} callsign={"AC7JT"} /> |
| 447.4000 | 442.4000 | Spanish Fork | WasFrnt | Teat Peak | K7UCS | UCARES | 123.0 | 145.2300 / 147.3400 | <RepeaterMapLink frequency={"447.400"} input={"442.400"} system={"local"} name={"Teat Peak"} location={"Spanish Fork"} callsign={"K7UCS"} /> |
| 447.4000 | 442.4000 | Monticello | Southeast | Abajo Peak | K7QEQ | GMRA | — | Cactus | <RepeaterMapLink frequency={"447.400"} input={"442.400"} system={"local"} name={"Abajo Peak"} location={"Monticello"} callsign={"K7QEQ"} /> |
| 447.4250 | 442.4250 | Saratoga Springs | WasFrnt | KE7NHU QTH | KE7NHU | — | 100.0 | — | <RepeaterMapLink frequency={"447.425"} input={"442.425"} system={"local"} name={"KE7NHU QTH"} location={"Saratoga Springs"} callsign={"KE7NHU"} /> |
| 447.4500 | 442.4500 | Monroe | Central | Monroe Peak | W7DHH | Skyline | 114.8 | 433.6500 I3576 | <RepeaterMapLink frequency={"447.450"} input={"442.450"} system={"local"} name={"Monroe Peak"} location={"Monroe"} callsign={"W7DHH"} /> |
| 447.4500 | 442.4500 | Sandy | WasFrnt | Sandy 11th Wo 13th E | N6DVZ | — | 110.9 | — | <RepeaterMapLink frequency={"447.450"} input={"442.450"} system={"local"} name={"Sandy 11th Wo 13th E"} location={"Sandy"} callsign={"N6DVZ"} /> |
| 447.4750 | 442.4750 | Riverton | WasFrnt | QTH | KK7GKG | — | 100.0 | — | <RepeaterMapLink frequency={"447.475"} input={"442.475"} system={"local"} name={"QTH"} location={"Riverton"} callsign={"KK7GKG"} /> |
| 447.5250 | 442.5250 | Salt Lake | WasFrnt | Bacchus | K2NWS | — | 107.2 | NWS | <RepeaterMapLink frequency={"447.525"} input={"442.525"} system={"local"} name={"Bacchus"} location={"Salt Lake"} callsign={"K2NWS"} /> |
| 447.5750 | 442.5750 | All Utah | Statewide | Statewide | WA7GTU | Statewide | — | — | <RepeaterMapLink frequency={"447.575"} input={"442.575"} system={"local"} name={"Statewide"} location={"All Utah"} callsign={"WA7GTU"} /> |
| 447.5750 | 442.5750 | Kearns | WasFrnt | 4814 S 4620 W Kearns | K7LNP | — | 114.8 | — | <RepeaterMapLink frequency={"447.575"} input={"442.575"} system={"local"} name={"4814 S 4620 W Kearns"} location={"Kearns"} callsign={"K7LNP"} /> |
| 447.6000 | 442.6000 | Lehi | WasFrnt | Point of the Mountain | KD7RBR | — | 162.2 | I3065 | <RepeaterMapLink frequency={"447.600"} input={"442.600"} system={"local"} name={"Point of the Mountain"} location={"Lehi"} callsign={"KD7RBR"} /> |
| 447.6250 | 442.6250 | Castledale | Price | Horn Mtn. | K7YI | — | 100.0 | Cactus / SDARC lists WX7Y / 88.5 Hz / standalone; conflict unresolved | <RepeaterMapLink frequency={"447.625"} input={"442.625"} system={"local"} name={"Horn Mtn."} location={"Castledale"} callsign={"K7YI"} /> |
| 447.6250 | 442.6250 | Sandy | WasFrnt | 1300 East 9400 South Sandy | KG7FMP | — | 100.0 | — | <RepeaterMapLink frequency={"447.625"} input={"442.625"} system={"local"} name={"1300 East 9400 South Sandy"} location={"Sandy"} callsign={"KG7FMP"} /> |
| 447.6500 | 442.6500 | Bountiful | WasFrnt | North Salt Lake Sewer Plant | K7DAV | DCARC | 123.0 | — | <RepeaterMapLink frequency={"447.6500"} input={"442.6500"} system={"local"} name={"North Salt Lake Sewer Plant"} location={"Bountiful"} callsign={"K7DAV"} /> |
| 447.6500 | 442.6500 | Paris, ID | North | 50 North Main St | AG7BL | BEARS | 123.0 | — | <RepeaterMapLink frequency={"447.650"} input={"442.650"} system={"local"} name={"50 North Main St"} location={"Paris, ID"} callsign={"AG7BL"} /> |
| 447.6500 | 442.6500 | Moab | Southeast | Willow | N2KNK | — | 151.4 | — | <RepeaterMapLink frequency={"447.650"} input={"442.650"} system={"local"} name={"Willow"} location={"Moab"} callsign={"N2KNK"} /> |
| 447.6750 | 442.6750 | Saratoga Springs | WasFrnt | AC7DU QTH Saratoga Springs | AC7DU | — | 100.0 | — | <RepeaterMapLink frequency={"447.675"} input={"442.675"} system={"local"} name={"AC7DU QTH Saratoga Springs"} location={"Saratoga Springs"} callsign={"AC7DU"} /> |
| 447.7000 | 442.7000 | Castledale | Price | Horn Mtn. | WX7Y | — | 123.0 | I3280 | <RepeaterMapLink frequency={"447.700"} input={"442.700"} system={"local"} name={"Horn Mtn."} location={"Castledale"} callsign={"WX7Y"} /> |
| 447.7000 | 442.7000 | Salt Lake | WasFrnt | South Salt Lake Fire Station 43 | KF7YXL | — | 100.0 | — | <RepeaterMapLink frequency={"447.700"} input={"442.700"} system={"local"} name={"South Salt Lake Fire Station 43"} location={"Salt Lake"} callsign={"KF7YXL"} /> |
| 447.7250 | 442.7250 | Highland | WasFrnt | KX7VC QTH | KX7VC | — | 167.9 | A29864 | <RepeaterMapLink frequency={"447.725"} input={"442.725"} system={"local"} name={"KX7VC QTH"} location={"Highland"} callsign={"KX7VC"} /> |
| 447.7500 | 442.7500 | West Jordan | WasFrnt | West Jordan | WD7P | — | 100.0 | W | <RepeaterMapLink frequency={"447.750"} input={"442.750"} system={"local"} name={"West Jordan"} location={"West Jordan"} callsign={"WD7P"} /> |
| 447.7750 | 442.7750 | Powder Mtn | Northeast | Powder Mtn | KE7EGG | WCSO | 123.0 | — | <RepeaterMapLink frequency={"447.775"} input={"442.775"} system={"local"} name={"Powder Mtn"} location={"Powder Mtn"} callsign={"KE7EGG"} /> |
| 447.8125 | 442.8125 | Tooele | WasFrnt | South Mtn | N6DVZ | — | — | — | <RepeaterMapLink frequency={"447.8125"} input={"442.8125"} system={"local"} name={"South Mtn"} location={"Tooele"} callsign={"N6DVZ"} /> |
| 447.8500 | 442.8500 | Sterling | Central | West of Sterling Antelope Valley | KB7K | — | 131.8 | — | <RepeaterMapLink frequency={"447.850"} input={"442.850"} system={"local"} name={"West of Sterling Antelope Valley"} location={"Sterling"} callsign={"KB7K"} /> |
| 447.8750 | 442.8750 | Draper | WasFrnt | Draper QTH | W7RLR | HDARC | 100.0 | — | <RepeaterMapLink frequency={"447.875"} input={"442.875"} system={"local"} name={"Draper QTH"} location={"Draper"} callsign={"W7RLR"} /> |
| 447.9000 | 442.9000 | Salt Lake | WasFrnt | Curry Peak | WD7SL | OLRC SoJdn | 114.8 | — | <RepeaterMapLink frequency={"447.900"} input={"442.900"} system={"local"} name={"Curry Peak"} location={"Salt Lake"} callsign={"WD7SL"} /> |
| 447.9250 | 442.9250 | Tremonton | WasFrnt | Riverside | N7RDS | NUTS | — | D-STAR B | <RepeaterMapLink frequency={"447.925"} input={"442.925"} system={"local"} name={"Riverside"} location={"Tremonton"} callsign={"N7RDS"} /> |
| 447.9375 | 442.9375 | Ensign Peak | WasFrnt | Ensign Peak | N6DVZ | DMR-Utah | — | DMR | <RepeaterMapLink frequency={"447.9375"} input={"442.9375"} system={"local"} name={"Ensign Peak"} location={"Ensign Peak"} callsign={"N6DVZ"} /> |
| 447.9500 | 442.9500 | Murray | WasFrnt | IHC Hospital Murray | KO7SLC | — | — | D-Star | <RepeaterMapLink frequency={"447.950"} input={"442.950"} system={"local"} name={"IHC Hospital Murray"} location={"Murray"} callsign={"KO7SLC"} /> |
| 447.9500 | 442.9500 | Ogden | WasFrnt | Ogden Sheriff Office | KE7EGG | — | — | D-Star | <RepeaterMapLink frequency={"447.950"} input={"442.950"} system={"local"} name={"Ogden Sheriff Office"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 447.9500 | 442.9500 | Sterling | Central | West of Sterling Antelope Valley | K7BSK | — | — | D-Star | <RepeaterMapLink frequency={"447.950"} input={"442.950"} system={"local"} name={"West of Sterling Antelope Valley"} location={"Sterling"} callsign={"K7BSK"} /> |
| 447.9500 | 442.9500 | Toquerville | Southwest | Hurricane Mesa | KF7YIX | Washington County | — | D-Star | <RepeaterMapLink frequency={"447.950"} input={"442.950"} system={"local"} name={"Hurricane Mesa"} location={"Toquerville"} callsign={"KF7YIX"} /> |
| 447.9625 | 442.9625 | Morgan | WasFrnt | Morgan Search & Rescue Bldg | KM7ARC | — | — | D-Star | <RepeaterMapLink frequency={"447.9625"} input={"442.9625"} system={"local"} name={"Morgan Search & Rescue Bldg"} location={"Morgan"} callsign={"KM7ARC"} /> |
| 447.9625 | 442.9625 | Salt Lake | WasFrnt | Butterfield Peak | W7XDX | — | — | — | <RepeaterMapLink frequency={"447.9625"} input={"442.9625"} system={"local"} name={"Butterfield Peak"} location={"Salt Lake"} callsign={"W7XDX"} /> |
| 447.9750 | 442.9750 | Davis County | WasFrnt | Bountiful Rifle Range | KF7ZNS | DCARES | — | D-Star | <RepeaterMapLink frequency={"447.975"} input={"442.975"} system={"local"} name={"Bountiful Rifle Range"} location={"Davis County"} callsign={"KF7ZNS"} /> |
| 447.9750 | 442.9750 | Provo | WasFrnt | KD7BBC QTH | NT3ST | — | — | D-Star | <RepeaterMapLink frequency={"447.975"} input={"442.975"} system={"local"} name={"KD7BBC QTH"} location={"Provo"} callsign={"NT3ST"} /> |
| 447.9750 | 442.9750 | Smithfield | North | Smithfield Fire Station 40 | AC7O | BARC | — | D-STAR B (DV) | <RepeaterMapLink frequency={"447.9750"} input={"442.9750"} system={"local"} name={"Smithfield Fire Station 40"} location={"Smithfield"} callsign={"AC7O"} /> |
| 447.9875 | 442.9875 | Malad ID | North | Pumice Plant south of Malad | KI7WQR | — | — | DMR | <RepeaterMapLink frequency={"447.9875"} input={"442.9875"} system={"local"} name={"Pumice Plant south of Malad"} location={"Malad ID"} callsign={"KI7WQR"} /> |
| 448.0000 | 443.0000 | Salt Lake | WasFrnt | Capital | W7DES | — | 100.0 | — | <RepeaterMapLink frequency={"448.000"} input={"443.000"} system={"local"} name={"Capital"} location={"Salt Lake"} callsign={"W7DES"} /> |
| 448.0250 | 443.0250 | Orem | WasFrnt | Orem QTH | KB7M | — | 100.0 | — | <RepeaterMapLink frequency={"448.025"} input={"443.025"} system={"local"} name={"Orem QTH"} location={"Orem"} callsign={"KB7M"} /> |
| 448.0500 | 443.0500 | St. George | Southwest | St. George QTH | N4NZA | — | — | DMR | <RepeaterMapLink frequency={"448.050"} input={"443.050"} system={"local"} name={"St. George QTH"} location={"St. George"} callsign={"N4NZA"} /> |
| 448.0500 | 443.0500 | Salt Lake | WasFrnt | 322 No 2200 W Bldg C SLC | K7CSW | SLPEAKARC | 100.0 | — | <RepeaterMapLink frequency={"448.050"} input={"443.050"} system={"local"} name={"322 No 2200 W Bldg C SLC"} location={"Salt Lake"} callsign={"K7CSW"} /> |
| 448.0750 | 443.0750 | Castledale | Price | Cedar Mtn. | K2NWS | — | — | D-Star | <RepeaterMapLink frequency={"448.075"} input={"443.075"} system={"local"} name={"Cedar Mtn."} location={"Castledale"} callsign={"K2NWS"} /> |
| 448.0750 | 443.0750 | Salt Lake | WasFrnt | Farnsworth Peak | KF6RAL | — | — | D-Star / Reported off-air; callsign discrepancy | <RepeaterMapLink frequency={"448.075"} input={"443.075"} system={"local"} name={"Farnsworth Peak"} location={"Salt Lake"} callsign={"KF6RAL"} /> |
| 448.1000 | 443.1000 | Cedar City | Southwest | Cedar City | N7DZP | — | — | — | <RepeaterMapLink frequency={"448.100"} input={"443.100"} system={"local"} name={"Cedar City"} location={"Cedar City"} callsign={"N7DZP"} /> |
| 448.1000 | 443.1000 | Salt Lake City | WasFrnt | Huntsman / University Hospital | N7CPR | — | 114.8 | — | <RepeaterMapLink frequency={"448.100"} input={"443.100"} system={"local"} name={"Huntsman / University Hospital"} location={"Salt Lake City"} callsign={"N7CPR"} /> |
| 448.1250 | 443.1250 | Murray | WasFrnt | Murray | N7HIW | — | 100.0 | — | <RepeaterMapLink frequency={"448.125"} input={"443.125"} system={"local"} name={"Murray"} location={"Murray"} callsign={"N7HIW"} /> |
| 448.1500 | 443.1500 | St. George | Southwest | Utah Hill | W7ZDL | — | 100.0 | FM / Fusion / WIRES-X | <RepeaterMapLink frequency={"448.1500"} input={"443.1500"} system={"local"} name={"Utah Hill"} location={"St. George"} callsign={"W7ZDL"} /> |
| 448.1500 | 443.1500 | Salt Lake | WasFrnt | Farnsworth Peak (KSTU FOX 13) | WA7VHF | UVHFS | 127.3 | 53.1500 | <RepeaterMapLink frequency={"448.1500"} input={"443.1500"} system={"local"} name={"Farnsworth Peak (KSTU FOX 13)"} location={"Salt Lake"} callsign={"WA7VHF"} /> |
| 448.1750 | 443.1750 | Salt Lake | WasFrnt | Ensign Peak | N7HIW | — | 100.0 | — | <RepeaterMapLink frequency={"448.175"} input={"443.175"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"N7HIW"} /> |
| 448.2000 | 443.2000 | Fish Haven | North | Fish Haven | K7OGM | — | 100.0 | — | <RepeaterMapLink frequency={"448.200"} input={"443.200"} system={"local"} name={"Fish Haven"} location={"Fish Haven"} callsign={"K7OGM"} /> |
| 448.2000 | 443.2000 | Lehi | WasFrnt | Lake Mountain (North) | K7UVA | UVARC | 100.0 | 146.7800 | <RepeaterMapLink frequency={"448.200"} input={"443.200"} system={"local"} name={"Lake Mountain (North)"} location={"Lehi"} callsign={"K7UVA"} /> |
| 448.2250 | 443.2250 | American Fork Canyon | WasFrnt | American Fork Canyon | K7UVA | — | 100.0 | — | <RepeaterMapLink frequency={"448.225"} input={"443.225"} system={"local"} name={"American Fork Canyon"} location={"American Fork Canyon"} callsign={"K7UVA"} /> |
| 448.2250 | 443.2250 | West Valley | WasFrnt | Lehi | KF7KGN | — | 100.0 | — | <RepeaterMapLink frequency={"448.225"} input={"443.225"} system={"local"} name={"Lehi"} location={"West Valley"} callsign={"KF7KGN"} /> |
| 448.2500 | 443.2500 | Payson | WasFrnt | West Mtn | N6QWU | — | 100.0 | — | <RepeaterMapLink frequency={"448.250"} input={"443.250"} system={"local"} name={"West Mtn"} location={"Payson"} callsign={"N6QWU"} /> |
| 448.2750 | 443.2750 | Manti | Central | Barton Pk. | K7BSK | Skyline | 114.8 | I3576 / Alternate tone reported: 107.2 Hz; unverified | <RepeaterMapLink frequency={"448.275"} input={"443.275"} system={"local"} name={"Barton Pk."} location={"Manti"} callsign={"K7BSK"} /> |
| 448.3000 | 443.3000 | Price | Price | Wood Hill | K7GX | — | 88.5 | I3270 E64264 | <RepeaterMapLink frequency={"448.300"} input={"443.300"} system={"local"} name={"Wood Hill"} location={"Price"} callsign={"K7GX"} /> |
| 448.3000 | 443.3000 | ATK Plant 3 | North | Blue Spring Hills | K7UB | GSARC | 123.0 | 145.4300 | — |
| 448.3250 | 443.3250 | Provo | WasFrnt | Mouth of Provo Canyon | K7UCS | UCARES | 103.5 | — | <RepeaterMapLink frequency={"448.3250"} input={"443.3250"} system={"local"} name={"Mouth of Provo Canyon"} location={"Provo"} callsign={"K7UCS"} /> |
| 448.3500 | 443.3500 | Draper | WasFrnt | South Mtn | N7GAD | — | — | — | <RepeaterMapLink frequency={"448.350"} input={"443.350"} system={"local"} name={"South Mtn"} location={"Draper"} callsign={"N7GAD"} /> |
| 448.3750 | 443.3750 | Sandy | WasFrnt | Sandy QTH | W7ROY | — | 100.0 | — | <RepeaterMapLink frequency={"448.375"} input={"443.375"} system={"local"} name={"Sandy QTH"} location={"Sandy"} callsign={"W7ROY"} /> |
| 448.3750 | 443.3750 | Wellington | Price | Maud Mine near Wellington | KJ7KCN | — | DCS 825 | — | <RepeaterMapLink frequency={"448.375"} input={"443.375"} system={"local"} name={"Maud Mine near Wellington"} location={"Wellington"} callsign={"KJ7KCN"} /> |
| 448.4000 | 443.4000 | Cedar City | Southwest | Iron Mtn. | KG7OOW | — | — | — | <RepeaterMapLink frequency={"448.400"} input={"443.400"} system={"local"} name={"Iron Mtn."} location={"Cedar City"} callsign={"KG7OOW"} /> |
| 448.4000 | 443.4000 | Salt Lake | WasFrnt | Intermountain Ridge | W6IHC | IHC | — | — | <RepeaterMapLink frequency={"448.400"} input={"443.400"} system={"local"} name={"Intermountain Ridge"} location={"Salt Lake"} callsign={"W6IHC"} /> |
| 448.4500 | 443.4500 | Bear Lake | North | Bear Lake | K7OGM | — | 123.0 | — | <RepeaterMapLink frequency={"448.450"} input={"443.450"} system={"local"} name={"Bear Lake"} location={"Bear Lake"} callsign={"K7OGM"} /> |
| 448.4500 | 443.4500 | Salt Lake | WasFrnt | Ensign Peak | KC7IIB | SLCOARES | 100.0 | — | <RepeaterMapLink frequency={"448.450"} input={"443.450"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"KC7IIB"} /> |
| 448.4750 | 443.4750 | Park City | WasFrnt | Murdock Peak | KB7HAF | — | — | — | <RepeaterMapLink frequency={"448.475"} input={"443.475"} system={"local"} name={"Murdock Peak"} location={"Park City"} callsign={"KB7HAF"} /> |
| 448.5250 | 443.5250 | Salt Lake | WasFrnt | Ensign Peak | K7XRD | SLCARC | 100.0 | FM / Fusion | <RepeaterMapLink frequency={"448.525"} input={"443.525"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"K7XRD"} /> |
| 448.5500 | 443.5500 | Castledale | Price | Cedar Mtn | WX7Y | — | 88.5 | — | <RepeaterMapLink frequency={"448.550"} input={"443.550"} system={"local"} name={"Cedar Mtn"} location={"Castledale"} callsign={"WX7Y"} /> |
| 448.5500 | 443.5500 | Salt Lake | WasFrnt | IHC - West Valley Lake Park Bl | W6IHC | — | 100.0 | — | <RepeaterMapLink frequency={"448.550"} input={"443.550"} system={"local"} name={"IHC - West Valley Lake Park Bl"} location={"Salt Lake"} callsign={"W6IHC"} /> |
| 448.5750 | 443.5750 | Ogden | WasFrnt | Little Mtn | W7SU | OARC | 100.0 | Inactive; site under review | — |
| 448.5750 | 443.5750 | Marysvale | Central | Mt Edna | N7IOD | WB7REL | 131.8 | — | <RepeaterMapLink frequency={"448.575"} input={"443.575"} system={"local"} name={"Mt Edna"} location={"Marysvale"} callsign={"N7IOD"} /> |
| 448.5750 | 443.5750 | Provo | WasFrnt | Provo City Hall | KM7GCR | Provo City | 123.0 | — | <RepeaterMapLink frequency={"448.575"} input={"443.575"} system={"local"} name={"Provo City Hall"} location={"Provo"} callsign={"KM7GCR"} /> |
| 448.6000 | 443.6000 | Page AZ | South | Navajo Mtn | WA7VHF | UVHFS | 100.0 | 146.8000 | <RepeaterMapLink frequency={"448.600"} input={"443.600"} system={"local"} name={"Navajo Mtn"} location={"Page AZ"} callsign={"WA7VHF"} /> |
| 448.6000 | 443.6000 | Ogden | WasFrnt | Mt Ogden | KE7EGG | WCSO | 123.0 | FM / Fusion | <RepeaterMapLink frequency={"448.600"} input={"443.600"} system={"local"} name={"Mt Ogden"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 448.6250 | 443.6250 | Salt Lake | WasFrnt | Flat Top | WA7GIE | DARS | — | Cactus | <RepeaterMapLink frequency={"448.625"} input={"443.625"} system={"local"} name={"Flat Top"} location={"Salt Lake"} callsign={"WA7GIE"} /> |
| 448.6500 | 443.6500 | Cedar City | Southwest | Blowhard | WB7FIO | DARS | — | Cactus / Private access | <RepeaterMapLink frequency={"448.650"} input={"443.650"} system={"local"} name={"Blowhard"} location={"Cedar City"} callsign={"WB7FIO"} /> |
| 448.6500 | 443.6500 | Coalville | WasFrnt | Lewis Peak | WA7GIE | DARS | — | — | <RepeaterMapLink frequency={"448.650"} input={"443.650"} system={"local"} name={"Lewis Peak"} location={"Coalville"} callsign={"WA7GIE"} /> |
| 448.6750 | 443.6750 | Milford | Southwest | Frisco Peak | K7JL | DARS | — | Cactus | <RepeaterMapLink frequency={"448.675"} input={"443.675"} system={"local"} name={"Frisco Peak"} location={"Milford"} callsign={"K7JL"} /> |
| 448.6750 | 443.6750 | Wendover | WasFrnt | Wendover Peak | WA7GIE | DARS | — | Cactus | <RepeaterMapLink frequency={"448.675"} input={"443.675"} system={"local"} name={"Wendover Peak"} location={"Wendover"} callsign={"WA7GIE"} /> |
| 448.7000 | 443.7000 | Lake Mountain | WasFrnt | Lake Mountain | N7IMF | UHDARC | 114.8 | — | <RepeaterMapLink frequency={"448.700"} input={"443.700"} system={"local"} name={"Lake Mountain"} location={"Lake Mountain"} callsign={"N7IMF"} /> |
| 448.7250 | 443.7250 | St. George | Southwest | Scrub Peak | WB6TNP | — | — | — | <RepeaterMapLink frequency={"448.725"} input={"443.725"} system={"local"} name={"Scrub Peak"} location={"St. George"} callsign={"WB6TNP"} /> |
| 448.7500 | 443.7500 | Kamas | WasFrnt | QTH KD7MCI | WA7GIE | DARS | — | Cactus IRLP | <RepeaterMapLink frequency={"448.750"} input={"443.750"} system={"local"} name={"QTH KD7MCI"} location={"Kamas"} callsign={"WA7GIE"} /> |
| 448.7500 | 443.7500 | Page AZ | South | Navajo Mtn | NA7DB | — | — | — | <RepeaterMapLink frequency={"448.750"} input={"443.750"} system={"local"} name={"Navajo Mtn"} location={"Page AZ"} callsign={"NA7DB"} /> |
| 448.7500 | 443.7500 | Preston ID | North | Hill top 5 mi NW Preston | KE7EYY | — | 88.5 | — | <RepeaterMapLink frequency={"448.750"} input={"443.750"} system={"local"} name={"Hill top 5 mi NW Preston"} location={"Preston ID"} callsign={"KE7EYY"} /> |
| 448.7750 | 443.7750 | Ogden | WasFrnt | Promontory Point | KE7EGG | WCSO | 123.0 | FM / Fusion | — |
| 448.8000 | 443.8000 | West Valley | WasFrnt | West Valley Fire Station | K2WVC | K2MJM | 100.0 | — | <RepeaterMapLink frequency={"448.800"} input={"443.800"} system={"local"} name={"West Valley Fire Station"} location={"West Valley"} callsign={"K2WVC"} /> |
| 448.8000 | 443.8000 | Cedar City | Southwest | Iron Mtn. | K7JH | RCARC | 100.0 | — | <RepeaterMapLink frequency={"448.800"} input={"443.800"} system={"local"} name={"Iron Mtn."} location={"Cedar City"} callsign={"K7JH"} /> |
| 448.8000 | 443.8000 | Evanston | Northeast | Bear River | K6JR | — | 131.8 | Allstar | <RepeaterMapLink frequency={"448.800"} input={"443.800"} system={"local"} name={"Bear River"} location={"Evanston"} callsign={"K6JR"} /> |
| 448.8250 | 443.8250 | Bluffdale | WasFrnt | Bluffdale | WA7VHF | UVHFS | 100.0 | — | <RepeaterMapLink frequency={"448.825"} input={"443.825"} system={"local"} name={"Bluffdale"} location={"Bluffdale"} callsign={"WA7VHF"} /> |
| 448.8500 | 443.8500 | Salt Lake | WasFrnt | Oquirrhs | KD7PB | — | — | — | <RepeaterMapLink frequency={"448.850"} input={"443.850"} system={"local"} name={"Oquirrhs"} location={"Salt Lake"} callsign={"KD7PB"} /> |
| 448.8750 | 443.8750 | Lehi | WasFrnt | WB7RPF QTH | KG7QWU | Lehi ARC | 100.0 | AllStar 406840 | <RepeaterMapLink frequency={"448.875"} input={"443.875"} system={"local"} name={"WB7RPF QTH"} location={"Lehi"} callsign={"KG7QWU"} /> |
| 448.9000 | 443.9000 | Provo | Provo | KF7OY QTH | KF7OY | — | — | — | <RepeaterMapLink frequency={"448.900"} input={"443.900"} system={"local"} name={"KF7OY QTH"} location={"Provo"} callsign={"KF7OY"} /> |
| 448.9250 | 443.9250 | Mendon | North | N7PKI QTH | N7PKI | — | 100.0 | — | <RepeaterMapLink frequency={"448.925"} input={"443.925"} system={"local"} name={"N7PKI QTH"} location={"Mendon"} callsign={"N7PKI"} /> |
| 448.9250 | 443.9250 | Lehi | WasFrnt | Lehi City Offices | KI7USB | — | 100.0 | — | <RepeaterMapLink frequency={"448.925"} input={"443.925"} system={"local"} name={"Lehi City Offices"} location={"Lehi"} callsign={"KI7USB"} /> |
| 448.9500 | 443.9500 | Payson | WasFrnt | West Mtn | WA7FFM | — | — | — | <RepeaterMapLink frequency={"448.950"} input={"443.950"} system={"local"} name={"West Mtn"} location={"Payson"} callsign={"WA7FFM"} /> |
| 448.9750 | 443.9750 | Bear Lake | North | Laketown Site | K7OGM | DARS | — | Cactus | <RepeaterMapLink frequency={"448.975"} input={"443.975"} system={"local"} name={"Laketown Site"} location={"Bear Lake"} callsign={"K7OGM"} /> |
| 448.9750 | 443.9750 | Vernon | West | Black Crook | WA7GIE | DARS | — | Cactus | <RepeaterMapLink frequency={"448.975"} input={"443.975"} system={"local"} name={"Black Crook"} location={"Vernon"} callsign={"WA7GIE"} /> |
| 449.0000 | 444.0000 | Salt Lake | WasFrnt | Nelson Peak | WA7GIE | DARS | — | Cactus | <RepeaterMapLink frequency={"449.000"} input={"444.000"} system={"local"} name={"Nelson Peak"} location={"Salt Lake"} callsign={"WA7GIE"} /> |
| 449.0500 | 444.0500 | Sunnyside | Price | Bruin Point | K7SDC | SDARC | 88.5 | 147.3200 I3270 E64264 / Sinbad hub | <RepeaterMapLink frequency={"449.050"} input={"444.050"} system={"local"} name={"Bruin Peak"} location={"Sunnyside"} callsign={"K7SDC"} /> |
| 449.0750 | 444.0750 | Ogden | WasFrnt | 1620 Swan Street | KW7TES | — | DCS 114 | — | <RepeaterMapLink frequency={"449.075"} input={"444.075"} system={"local"} name={"1620 Swan Street"} location={"Ogden"} callsign={"KW7TES"} /> |
| 449.0750 | 444.0750 | Provo BYU | WasFrnt | BYU | N7BYU | KI7TD | 167.9 | E | <RepeaterMapLink frequency={"449.075"} input={"444.075"} system={"local"} name={"BYU"} location={"Provo BYU"} callsign={"N7BYU"} /> |
| 449.1000 | 444.1000 | Kanab | Southwest | Kanab TV site | N7YSE | — | 100.0 | — | <RepeaterMapLink frequency={"449.100"} input={"444.100"} system={"local"} name={"Kanab TV site"} location={"Kanab"} callsign={"N7YSE"} /> |
| 449.1000 | 444.1000 | Moab | Southeast | Bald Mesa | K7QEQ | GMRA | — | Cactus | <RepeaterMapLink frequency={"449.100"} input={"444.100"} system={"local"} name={"Bald Mesa"} location={"Moab"} callsign={"K7QEQ"} /> |
| 449.1500 | 444.1500 | Farnsworth Peak | WasFrnt | Farnsworth Peak | K7JL | — | 100.0 | FM / Fusion / WIRES-X | <RepeaterMapLink frequency={"449.150"} input={"444.150"} system={"local"} name={"Farnsworth Peak"} location={"Farnsworth Peak"} callsign={"K7JL"} /> |
| 449.1750 | 444.1750 | Draper | WasFrnt | Point of the Mountain | KA7EGC | — | 131.8 | 447.8750 I3065 | <RepeaterMapLink frequency={"449.175"} input={"444.175"} system={"local"} name={"Point of the Mountain"} location={"Draper"} callsign={"KA7EGC"} /> |
| 449.2000 | 444.2000 | Burley ID, ID | North | MT. Harrison | WA7UHW | — | — | — | <RepeaterMapLink frequency={"449.200"} input={"444.200"} system={"local"} name={"MT. Harrison"} location={"Burley ID, ID"} callsign={"WA7UHW"} /> |
| 449.2000 | 444.2000 | Provo | WasFrnt | Lake Mountain Citadel site | WA7FFM | — | — | — | <RepeaterMapLink frequency={"449.200"} input={"444.200"} system={"local"} name={"Lake Mountain Citadel site"} location={"Provo"} callsign={"WA7FFM"} /> |
| 449.2250 | 444.2250 | Millcreek | WasFrnt | Millcreek | KG7QWU | Lehi ARC | 100.0 | AllStar 41716 | <RepeaterMapLink frequency={"449.225"} input={"444.225"} system={"local"} name={"Millcreek"} location={"Millcreek"} callsign={"KG7QWU"} /> |
| 449.2500 | 444.2500 | Statewide | Statewide | Statewide | KE7GHK | UTTHREAT | 186.2 | 145.4100 | <RepeaterMapLink frequency={"449.250"} input={"444.250"} system={"local"} name={"Statewide"} location={"Statewide"} callsign={"KE7GHK"} /> |
| 449.2500 | 444.2500 | Logan | North | Logan | AC7II | SNP | 103.5 | — | <RepeaterMapLink frequency={"449.250"} input={"444.250"} system={"local"} name={"Logan"} location={"Logan"} callsign={"AC7II"} /> |
| 449.2500 | 444.2500 | Riverton | WasFrnt | Salt Lake | K7MLA | SNP | — | — | <RepeaterMapLink frequency={"449.250"} input={"444.250"} system={"local"} name={"Salt Lake"} location={"Riverton"} callsign={"K7MLA"} /> |
| 449.2500 | 444.2500 | Statewide | Utah SNP | Utah | (Shared) | Non Prot | — | — | <RepeaterMapLink frequency={"449.250"} input={"444.250"} system={"local"} name={"Utah"} location={"Statewide"} callsign={"(Shared)"} /> |
| 449.2500 | 444.2500 | Statewide | WasFrnt | Statewide | W7DES | SNP | 100.0 | — | <RepeaterMapLink frequency={"449.250"} input={"444.250"} system={"local"} name={"Statewide"} location={"Statewide"} callsign={"W7DES"} /> |
| 449.2750 | 444.2750 | Hurricane | Southwest | Hurricane Mesa | K5JCA | — | 110.9 | — | <RepeaterMapLink frequency={"449.275"} input={"444.275"} system={"local"} name={"Hurricane Mesa"} location={"Hurricane"} callsign={"K5JCA"} /> |
| 449.2750 | 444.2750 | Salt Lake | WasFrnt | Ensign Peak | WA7VHF | — | 100.0 | — | <RepeaterMapLink frequency={"449.2750"} input={"444.2750"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"WA7VHF"} /> |
| 449.3000 | 444.3000 | East of Holden | Central | Beesting Peak | KB7K | — | 131.8 | — | <RepeaterMapLink frequency={"449.300"} input={"444.300"} system={"local"} name={"Beesting Peak"} location={"East of Holden"} callsign={"KB7K"} /> |
| 449.3000 | 444.3000 | Logan | North | Logan QTH | W7BOZ | — | 103.5 | I7576 / E558836 | <RepeaterMapLink frequency={"449.300"} input={"444.300"} system={"local"} name={"Logan QTH"} location={"Logan"} callsign={"W7BOZ"} /> |
| 449.3000 | 444.3000 | Salt Lake | WasFrnt | Salt Lake | K7DOU | — | — | — | <RepeaterMapLink frequency={"449.300"} input={"444.300"} system={"local"} name={"Salt Lake"} location={"Salt Lake"} callsign={"K7DOU"} /> |
| 449.3250 | 444.3250 | Logan | North | Logan | N7RRZ | — | 156.7 | — | <RepeaterMapLink frequency={"449.325"} input={"444.325"} system={"local"} name={"Logan"} location={"Logan"} callsign={"N7RRZ"} /> |
| 449.3250 | 444.3250 | St. George | Southwest | Seegmiller | KD7GEP | — | — | — | <RepeaterMapLink frequency={"449.325"} input={"444.325"} system={"local"} name={"Seegmiller"} location={"St. George"} callsign={"KD7GEP"} /> |
| 449.3250 | 444.3250 | Provo | WasFrnt | Utah Valley Hospital | K7UCS | UCARES | 100.0 | — | <RepeaterMapLink frequency={"449.3250"} input={"444.3250"} system={"local"} name={"Utah Valley Hospital"} location={"Provo"} callsign={"K7UCS"} /> |
| 449.3500 | 444.3500 | Price | Price | Wood Hill | KA7LEG | — | — | — | <RepeaterMapLink frequency={"449.350"} input={"444.350"} system={"local"} name={"Wood Hill"} location={"Price"} callsign={"KA7LEG"} /> |
| 449.3500 | 444.3500 | St. George | St. George | KI2U QTH | KI2U | — | — | — | <RepeaterMapLink frequency={"449.350"} input={"444.350"} system={"local"} name={"KI2U QTH"} location={"St. George"} callsign={"KI2U"} /> |
| 449.3500 | 444.3500 | Tooele | West | South Mtn. | W7EO | — | 100.0 | — | <RepeaterMapLink frequency={"449.350"} input={"444.350"} system={"local"} name={"South Mtn."} location={"Tooele"} callsign={"W7EO"} /> |
| 449.3750 | 444.3750 | Lava Hot Spr , ID | North | Sedgwick Peak | AE7TA | BARC | 88.5 | BARC | <RepeaterMapLink frequency={"449.375"} input={"444.375"} system={"local"} name={"Sedgwick Peak"} location={"Lava Hot Spr , ID"} callsign={"AE7TA"} /> |
| 449.4000 | 444.4000 | Salt Lake | WasFrnt | Ensign Peak | K7JL | — | 100.0 | — | <RepeaterMapLink frequency={"449.400"} input={"444.400"} system={"local"} name={"Ensign Peak"} location={"Salt Lake"} callsign={"K7JL"} /> |
| 449.4250 | 444.4250 | Salt Lake | WasFrnt | Nelson Peak | WA7GIE | — | 100.0 | 449.4750 I5620 | <RepeaterMapLink frequency={"449.425"} input={"444.425"} system={"local"} name={"Nelson Peak"} location={"Salt Lake"} callsign={"WA7GIE"} /> |
| 449.4750 | 444.4750 | Provo | WasFrnt | Lake Mountain | WA7GIE | — | 100.0 | 449.4250 I5620 | <RepeaterMapLink frequency={"449.475"} input={"444.475"} system={"local"} name={"Lake Mountain"} location={"Provo"} callsign={"WA7GIE"} /> |
| 449.5000 | 444.5000 | Cedar City | Southwest | Iron Mtn. | WR7AAA | RCARC | 100.0 | — | <RepeaterMapLink frequency={"449.500"} input={"444.500"} system={"local"} name={"Iron Mtn."} location={"Cedar City"} callsign={"WR7AAA"} /> |
| 449.5000 | 444.5000 | Salt Lake | WasFrnt | Farnsworth Pk | K7JL | — | 100.0 | — | <RepeaterMapLink frequency={"449.500"} input={"444.500"} system={"local"} name={"Farnsworth Pk"} location={"Salt Lake"} callsign={"K7JL"} /> |
| 449.5250 | 444.5250 | Brighton | WasFrnt | Scotts Peak | K7JL | — | 131.8 | 147.2000 | <RepeaterMapLink frequency={"449.525"} input={"444.525"} system={"local"} name={"Scotts Peak"} location={"Brighton"} callsign={"K7JL"} /> |
| 449.5500 | 444.5500 | Coalville | WasFrnt | Lewis Peak | WA7GIE | — | 100.0 | IRLP | <RepeaterMapLink frequency={"449.550"} input={"444.550"} system={"local"} name={"Lewis Peak"} location={"Coalville"} callsign={"WA7GIE"} /> |
| 449.5500 | 444.5500 | Wendover | WasFrnt | Wendover Peak | WA7GIE | — | 123.0 | 449.4250 IRLP | <RepeaterMapLink frequency={"449.550"} input={"444.550"} system={"local"} name={"Wendover Peak"} location={"Wendover"} callsign={"WA7GIE"} /> |
| 449.5500 | 444.5500 | Apple Valley | Southwest | Little Creek Mesa | KG7FOT | — | 100.0 | — | <RepeaterMapLink frequency={"449.550"} input={"444.550"} system={"local"} name={"Little Creek Mesa"} location={"Apple Valley"} callsign={"KG7FOT"} /> |
| 449.5750 | 444.5750 | Orem | WasFrnt | Orem | N7FOC | — | 100.0 | — | <RepeaterMapLink frequency={"449.575"} input={"444.575"} system={"intertie"} name={"Orem"} location={"Orem"} callsign={"N7FOC"} /> |
| 449.5750 | 444.5750 | Wellsville | North | Wellsville | NU7TS | BARC | — | D-STAR B | <RepeaterMapLink frequency={"449.575"} input={"444.575"} system={"local"} name={"Wellsville"} location={"Wellsville"} callsign={"NU7TS"} /> |
| 449.6000 | 444.6000 | Minersville | Southwest | Black Mtn | KI7NRX | — | 100.0 | — | <RepeaterMapLink frequency={"449.600"} input={"444.600"} system={"local"} name={"Black Mtn"} location={"Minersville"} callsign={"KI7NRX"} /> |
| 449.6250 | 444.6250 | Logan | North | Mt. Logan | WA7KMF | BARC | 103.5 | 146.7200 | <RepeaterMapLink frequency={"449.625"} input={"444.625"} system={"local"} name={"Mt. Logan"} location={"Logan"} callsign={"WA7KMF"} /> |
| 449.6500 | 444.6500 | Logan | WasFrnt | Mt Pisgah | AC7II | — | 100.0 | — | <RepeaterMapLink frequency={"449.650"} input={"444.650"} system={"local"} name={"Mt Pisgah"} location={"Logan"} callsign={"AC7II"} /> |
| 449.6750 | 444.6750 | Provo | WasFrnt | Lake Mountain (South) | K7UCS | UCARES | 173.8 | 448.3250 | <RepeaterMapLink frequency={"449.675"} input={"444.675"} system={"local"} name={"Lake Mountain (South)"} location={"Provo"} callsign={"K7UCS"} /> |
| 449.7000 | 444.7000 | Bear Lake | North | Bear Lake | K7OGM | — | 100.0 | — | <RepeaterMapLink frequency={"449.700"} input={"444.700"} system={"local"} name={"Bear Lake"} location={"Bear Lake"} callsign={"K7OGM"} /> |
| 449.7000 | 444.7000 | Cedar Fort, Ut | WasFrnt | Internet Hill | KO7R | — | 127.3 | — | <RepeaterMapLink frequency={"449.700"} input={"444.700"} system={"local"} name={"Internet Hill"} location={"Cedar Fort, Ut"} callsign={"KO7R"} /> |
| 449.7000 | 444.7000 | Kaysville | WasFrnt | Kaysville Sewer Treat Plant | K7DOU | DCARC | 100.0 | FM / Fusion | <RepeaterMapLink frequency={"449.700"} input={"444.700"} system={"local"} name={"Kaysville Sewer Treat Plant"} location={"Kaysville"} callsign={"K7DOU"} /> |
| 449.7000 | 444.7000 | St. George | Southwest | Schmutz Hill | K7SG | — | 100.0 | — | <RepeaterMapLink frequency={"449.700"} input={"444.700"} system={"local"} name={"Schmutz Hill"} location={"St. George"} callsign={"K7SG"} /> |
| 449.7000 | 444.7000 | Vernal | Northeast | Vernal | W7BYU | W7BYU | 136.5 | Operational status unconfirmed | <RepeaterMapLink frequency={"449.700"} input={"444.700"} system={"local"} name={"Vernal"} location={"Vernal"} callsign={"W7BYU"} /> |
| 449.7250 | 444.7250 | Salt Lake | WasFrnt | Butterfield Pk. | WB7TSQ | ERC | 151.4 | — | <RepeaterMapLink frequency={"449.725"} input={"444.725"} system={"local"} name={"Butterfield Pk."} location={"Salt Lake"} callsign={"WB7TSQ"} /> |
| 449.7500 | 444.7500 | West Mayfield | Central | West Mayfield | N7YFZ | — | 131.8 | — | <RepeaterMapLink frequency={"449.750"} input={"444.750"} system={"local"} name={"West Mayfield"} location={"West Mayfield"} callsign={"N7YFZ"} /> |
| 449.7500 | 444.7500 | Salt Lake | WasFrnt | Salt Lake | KA7OEI | — | 151.4 | — | <RepeaterMapLink frequency={"449.750"} input={"444.750"} system={"local"} name={"Salt Lake"} location={"Salt Lake"} callsign={"KA7OEI"} /> |
| 449.7500 | 444.7500 | St. George | Southwest | Utah Hill | W7AOR | N7ARR | 123.0 | — | <RepeaterMapLink frequency={"449.750"} input={"444.750"} system={"local"} name={"Utah Hill"} location={"St. George"} callsign={"W7AOR"} /> |
| 449.7750 | 444.7750 | Pleasant Grove | WasFrnt | Pleasant Grove | K8BKT | — | — | — | <RepeaterMapLink frequency={"449.775"} input={"444.775"} system={"local"} name={"Pleasant Grove"} location={"Pleasant Grove"} callsign={"K8BKT"} /> |
| 449.8000 | 444.8000 | Woodland Hills | WasFrnt | Woodland Hills | KC7WSU | DMR-Utah | — | — | <RepeaterMapLink frequency={"449.800"} input={"444.800"} system={"local"} name={"Woodland Hills"} location={"Woodland Hills"} callsign={"KC7WSU"} /> |
| 449.8000 | 444.8000 | Mantua | North | Mt Pisgah | WA7KMF | BARC | 103.5 | — | <RepeaterMapLink frequency={"449.800"} input={"444.800"} system={"local"} name={"Mt Pisgah"} location={"Mantua"} callsign={"WA7KMF"} /> |
| 449.8250 | 444.8250 | Provo | WasFrnt | Provo | KB7YOT | — | 167.9 | — | <RepeaterMapLink frequency={"449.825"} input={"444.825"} system={"local"} name={"Provo"} location={"Provo"} callsign={"KB7YOT"} /> |
| 449.8500 | 444.8500 | Kanab | South | Kanab | W7NRC | — | — | — | <RepeaterMapLink frequency={"449.850"} input={"444.850"} system={"local"} name={"Kanab"} location={"Kanab"} callsign={"W7NRC"} /> |
| 449.8500 | 444.8500 | Provo | WasFrnt | Lake Mountain | WA7FFM | UVRMC | 146.2 | — | — |
| 449.8750 | 444.8750 | Layton | WasFrnt | Shepherd Peak | K7DAV | DCARC | DCS 051 | Fusion / WIRES-X | <RepeaterMapLink frequency={"449.875"} input={"444.875"} system={"local"} name={"Shepherd Peak"} location={"Layton"} callsign={"K7DAV"} /> |
| 449.9000 | 444.9000 | Vernal | Northeast | Uintah County EOC | W7BAR | Borderline ARC | 136.5 | IRLP 7705 | <RepeaterMapLink frequency={"449.900"} input={"444.900"} system={"local"} name={"Uintah Co EOC"} location={"Vernal"} callsign={"W7BAR"} /> |
| 449.9250 | 444.9250 | Cedar City | Southwest | Rowberry | WR7AAA | — | 100.0 | — | <RepeaterMapLink frequency={"449.925"} input={"444.925"} system={"local"} name={"Rowberry"} location={"Cedar City"} callsign={"WR7AAA"} /> |
| 449.9250 | 444.9250 | Bountiful | WasFrnt | Bountiful Golf Course | K7DAV | DCARC | 100.0 | FM / Fusion | <RepeaterMapLink frequency={"449.925"} input={"444.925"} system={"local"} name={"Bountiful Golf Course"} location={"Bountiful"} callsign={"K7DAV"} /> |
| 449.9500 | 444.9500 | Clearfield | WasFrnt | Clearfield Civic Center | NJ7J | — | 123.0 | I3876 | <RepeaterMapLink frequency={"449.950"} input={"444.950"} system={"local"} name={"Clearfield Civic Center"} location={"Clearfield"} callsign={"NJ7J"} /> |
| 449.9500 | 444.9500 | Midway | WasFrnt | Midway | N7ZOI | — | — | — | <RepeaterMapLink frequency={"449.950"} input={"444.950"} system={"local"} name={"Midway"} location={"Midway"} callsign={"N7ZOI"} /> |
| 449.9500 | 444.9500 | Vernon | West | Vernon Hills | W7EO | TCARES | 100.0 | — | <RepeaterMapLink frequency={"449.950"} input={"444.950"} system={"local"} name={"Vernon Hills"} location={"Vernon"} callsign={"W7EO"} /> |
| 449.9750 | 444.9750 | Lake Mountain | WasFrnt | Lake Mountain (South) | K7UCS | UCARES | 131.8 | — | <RepeaterMapLink frequency={"449.975"} input={"444.975"} system={"local"} name={"Lake Mountain (South)"} location={"Lake Mountain"} callsign={"K7UCS"} /> |
 
</div>
</details>
 
<details id="thirty-three-cm-repeaters" className="repeater-section">
<summary>33-cm Repeater List (5)</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Area | Site Name | Call | Sponsor | CTCSS | Links | Map |
|---:|---:|---|---|---|---|---|---|---| :---: |
| 927.0625 | 902.0625 | Provo | WasFrnt | BYU | NG6K | UDRN | — | DMR CC1 | <RepeaterMapLink frequency={"927.0625"} input={"902.0625"} system={"local"} name={"BYU"} location={"Provo"} callsign={"NG6K"} /> |
| 927.1125 | 902.1125 | Salt Lake | WasFrnt | Butterfield Peak | W7XDX | — | DCS 432 | FM / DMR CC1 | <RepeaterMapLink frequency={"927.1125"} input={"902.1125"} system={"local"} name={"Butterfield Peak"} location={"Salt Lake"} callsign={"W7XDX"} /> |
| 927.1625 | 902.1625 | Cedar Hills | WasFrnt | QTH | NG6K | — | DCS 026 | DMR / DMR CC1; analog access unconfirmed | <RepeaterMapLink frequency={"927.1625"} input={"902.1625"} system={"local"} name={"QTH"} location={"Cedar Hills"} callsign={"NG6K"} /> |
| 927.5875 | 902.5875 | Salt Lake | WasFrnt | W7XDX QTH | W7XDX | — | DCS 432 | — | <RepeaterMapLink frequency={"927.5875"} input={"902.5875"} system={"local"} name={"W7XDX QTH"} location={"Salt Lake"} callsign={"W7XDX"} /> |
| 927.9875 | 902.9875 | Lehi | WasFrnt | Lehi QTH | KF7KGN | — | 100.0 | E914870 / Alternate tone 186.2 Hz reported | <RepeaterMapLink frequency={"927.9875"} input={"902.9875"} system={"local"} name={"Lehi QTH"} location={"Lehi"} callsign={"KF7KGN"} /> |
 
</div>
</details>
 
<details id="twenty-three-cm-repeaters" className="repeater-section">
<summary>23-cm Repeater List (8)</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Area | Site Name | Call | Sponsor | CTCSS | Links | Map |
|---:|---:|---|---|---|---|---|---|---| :---: |
| 1282.0600 | 1270.0600 | St. George | Southwest | St. George QTH | K6FEU | — | 100.0 | — | <RepeaterMapLink frequency={"1282.060"} input={"1270.060"} system={"local"} name={"St. George QTH"} location={"St. George"} callsign={"K6FEU"} /> |
| 1283.0000 | 1271.0000 | Statewide | Statewide | Shared test pair | (Shared) | Non-Prot | — | — | — |
| 1284.4000 | 1272.4000 | Ogden | WasFrnt | Ogden Sheriff Office | KE7EGG | — | — | — | <RepeaterMapLink frequency={"1284.400"} input={"1272.400"} system={"local"} name={"Ogden Sheriff Office"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 1287.0000 | 1275.0000 | Salt Lake | WasFrnt | Farnsworth Peak | KF6RAL | — | — | D-Star / Alternate callsign WA7VHF reported; input disputed | <RepeaterMapLink frequency={"1287.000"} input={"1275.000"} system={"local"} name={"Farnsworth Peak"} location={"Salt Lake"} callsign={"KF6RAL"} /> |
| 1298.7500 | 1298.7500 | Ogden | WasFrnt | Ogden Sheriff Office | KE7EGG | — | — | D-Star / Input disputed; verify before use | <RepeaterMapLink frequency={"1298.750"} input={"1298.750"} system={"local"} name={"Ogden Sheriff Office"} location={"Ogden"} callsign={"KE7EGG"} /> |
| 1299.2500 | 1299.2500 | Salt Lake | WasFrnt | Farnsworth Peak | KF6RAL | — | — | D-Star / Reported temporarily off-air; input unverified | <RepeaterMapLink frequency={"1299.250"} input={"1299.250"} system={"local"} name={"Farnsworth Peak"} location={"Salt Lake"} callsign={"KF6RAL"} /> |
| 1299.2500 | 1299.2500 | Toquerville | Southwest | Hurricane Mesa | KF7YIX | Washington County | — | D-Star / Reported off-air; input disputed | <RepeaterMapLink frequency={"1299.250"} input={"1299.250"} system={"local"} name={"Hurricane Mesa"} location={"Toquerville"} callsign={"KF7YIX"} /> |
| 1299.7500 | 1299.7500 | Smithfield | North | Smithfield Fire Station 40 | AC7O | BARC | — | D-STAR A (DD data; simplex) | <RepeaterMapLink frequency={"1299.7500"} input={"1299.7500"} system={"local"} name={"Smithfield Fire Station 40"} location={"Smithfield"} callsign={"AC7O"} /> |
 
</div>
</details>
 
 
## Linked Repeater Systems
 
This page contains linked repeater systems commonly used throughout Utah and surrounding areas.
 
<RepeaterJumpCards
  cards={[
    {
      id: 'sinbad-linked',
      title: 'Sinbad / SDARC',
      subtitle: '11 repeaters',
    },
    {
      id: 'skyline-linked',
      title: 'Skyline',
      subtitle: '8 repeaters',
    },
    {
      id: 'intertie-linked',
      title: 'Intermountain Intertie',
      subtitle: '22 repeaters',
    },
  ]}
/>
 
<style>{`
.repeater-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  margin: 1.5rem 0 2rem;
}
 
.repeater-summary-card {
  border: 1px solid var(--ifm-color-emphasis-300);
  border-left: 6px solid var(--ifm-color-primary);
  border-radius: 12px;
  padding: 1rem;
  background: var(--ifm-background-surface-color);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
 
.repeater-summary-card strong {
  display: block;
  color: var(--ifm-color-primary-darkest);
  font-size: 1rem;
}
 
.repeater-summary-card span {
  display: block;
  margin-top: 0.25rem;
  color: var(--ifm-color-emphasis-700);
}
 
.repeater-section {
  margin: 1rem 0;
  border: 1px solid var(--ifm-color-emphasis-300);
  border-radius: 12px;
  background: var(--ifm-background-surface-color);
  overflow: hidden;
}
 
.repeater-section summary {
  cursor: pointer;
  padding: 1rem 1.25rem;
  font-weight: 800;
  color: var(--ifm-color-primary-darkest);
  background: var(--ifm-color-emphasis-100);
}
 
.repeater-table-wrap {
  overflow-x: auto;
  padding: 0 1rem 1rem;
}
 
.repeater-table-wrap table {
  min-width: 900px;
  width: 100%;
}
 
.repeater-table-wrap th {
  white-space: nowrap;
}
`}</style>
 
<details id="sinbad-linked" className="repeater-section">
<summary>Sinbad / SDARC Linked System</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Site Name | Callsign | CTCSS | Notes | Map |
|---:|---:|---|---|---:|---| :---: |
| 145.3100 | 144.7100 | Ford Ridge | K7SDC | 88.5 | — | <RepeaterMapLink frequency={"145.310"} input={"144.710"} system={"sinbad"} name={"Ford Ridge"} callsign={"K7SDC"} /> |
| 145.4900 | 144.8900 | Flat Top | WB7BYU | 136.5 | — | <RepeaterMapLink frequency={"145.490"} input={"144.890"} system={"sinbad"} name={"Flat Top"} callsign={"WB7BYU"} /> |
| 146.6100 | 146.0100 | Abajo Peak | K7SDC | 88.5 | — | <RepeaterMapLink frequency={"146.610"} input={"146.010"} system={"sinbad"} name={"Abajo Peak"} callsign={"K7SDC"} /> |
| 146.7600 | 146.1600 | Bald Mesa | K7QEQ | 88.5 | — | <RepeaterMapLink frequency={"146.760"} input={"146.160"} system={"sinbad"} name={"Bald Mesa"} callsign={"K7QEQ"} /> |
| 146.9000 | 146.3000 | Moab Downtown | K7QEQ | 88.5 | — | <RepeaterMapLink frequency={"146.900"} input={"146.300"} system={"sinbad"} name={"Moab Downtown"} callsign={"K7QEQ"} /> |
| 147.0400 | 147.6400 | Grizzly Ridge | W7BAR | 136.5 | — | <RepeaterMapLink frequency={"147.040"} input={"147.640"} system={"sinbad"} name={"Grizzly Ridge"} callsign={"W7BAR"} /> |
| 147.0600 | 147.6600 | Horn Mountain | K7SDC | 88.5 | — | <RepeaterMapLink frequency={"147.060"} input={"147.660"} system={"sinbad"} name={"Horn Mountain"} callsign={"K7SDC"} /> |
| 147.0800 | 147.6800 | Boarding House Ridge | K7SDC | 88.5 | — | <RepeaterMapLink frequency={"147.080"} input={"147.680"} system={"sinbad"} name={"Boarding House Ridge"} callsign={"K7SDC"} /> |
| 147.0800 | 147.6800 | Henry Mountain | K7SDC | 136.5 | — | <RepeaterMapLink frequency={"147.080"} input={"147.680"} system={"sinbad"} name={"Henry Mountain"} callsign={"K7SDC"} /> |
| 147.0800 | 147.6800 | Lake Mountain | K7SDC | 77.0 | — | <RepeaterMapLink frequency={"147.080"} input={"147.680"} system={"sinbad"} name={"Lake Mountain"} callsign={"K7SDC"} /> |
| 147.1400 | 147.7400 | Cedar Mountain | K7SDC | 88.5 | Linked | <RepeaterMapLink frequency={"147.140"} input={"147.740"} system={"sinbad"} name={"Cedar Mountain"} callsign={"K7SDC"} /> |
| 147.1200 | 147.7200 | Cedar Mountain (Intertie) | WX7Y | 100.0 | Linked | <RepeaterMapLink frequency={"147.120"} input={"147.720"} system={"sinbad"} name={"Cedar Mountain (Intertie)"} callsign={"WX7Y"} /> |
| 147.2000 | 147.8000 | Star Point | K7SDC | 88.5 | — | <RepeaterMapLink frequency={"147.200"} input={"147.800"} system={"sinbad"} name={"Star Point"} callsign={"K7SDC"} /> |
| 147.3200 | 147.9200 | Bruin Peak | K7SDC | 88.5 | — | <RepeaterMapLink frequency={"147.320"} input={"147.920"} system={"sinbad"} name={"Bruin Peak"} callsign={"K7SDC"} /> |
| 222.8400 | 224.4400 | Boarding House Ridge | WX7Y | 88.5 | 1.25 m | <RepeaterMapLink frequency={"222.840"} input={"224.440"} system={"sinbad"} name={"Boarding House Ridge"} callsign={"WX7Y"} /> |
| 447.6250 | 442.6250 | Horn Mountain | WX7Y | 88.5 | 70 cm | <RepeaterMapLink frequency={"447.625"} input={"442.625"} system={"sinbad"} name={"Horn Mountain"} callsign={"WX7Y"} /> |
 
 
</div>
</details>
 
<details id="skyline-linked" className="repeater-section">
<summary>Skyline Linked System</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Site Name | Sponsor | Links | Map |
|---:|---:|---|---|---|---| :---: |
| 146.6600 | 146.0600 | Ephraim | Horseshoe Flat | Skyline | 433.6500 | <RepeaterMapLink frequency={"146.660"} input={"146.060"} system={"skyline"} name={"Horseshoe Flat"} location={"Ephraim"} /> |
| 146.7200 | 146.1200 | Glendale | Spencer Bench | Skyline | 447.4500 | <RepeaterMapLink frequency={"146.720"} input={"146.120"} system={"skyline"} name={"Spencer Bench"} location={"Glendale"} /> |
| 146.7200 | 146.1200 | Manti | Barton Peak | Skyline | 447.4500 | <RepeaterMapLink frequency={"146.720"} input={"146.120"} system={"skyline"} name={"Barton Peak"} location={"Manti"} /> |
| 146.8600 | 146.2600 | Monroe | Monroe Peak | Skyline | 433.6500 | <RepeaterMapLink frequency={"146.860"} input={"146.260"} system={"skyline"} name={"Monroe Peak"} location={"Monroe"} /> |
| 147.1000 | 147.7000 | East Holden | Beesting Peak | Skyline | 433.6500 | <RepeaterMapLink frequency={"147.100"} input={"147.700"} system={"skyline"} name={"Beesting Peak"} location={"East Holden"} /> |
| 447.4500 | 442.4500 | Monroe | Monroe Peak | Skyline | 433.6500 | <RepeaterMapLink frequency={"447.450"} input={"442.450"} system={"skyline"} name={"Monroe Peak"} location={"Monroe"} /> |
| 448.2750 | 443.2750 | Manti | Barton Peak | Skyline | IRLP I3576 | <RepeaterMapLink frequency={"448.275"} input={"443.275"} system={"skyline"} name={"Barton Peak"} location={"Manti"} /> |
 
</div>
</details>
 
<details id="intertie-linked" className="repeater-section">
<summary>Intermountain Intertie (Snowlink)</summary>
 
<div className="repeater-table-wrap repeater-frequency-table">
 
| <span className="operator-only">Frequency</span><span className="technical-only">Output (RX)</span> | <span className="technical-only">Input (TX)</span> | Location | Site Name | Sponsor | CTCSS | Map |
|---:|---:|---|---|---|---:| :---: |
| 147.1200 | 147.7200 | Salt Lake City, UT | Farnsworth Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.120"} input={"147.720"} system={"intertie"} name={"Farnsworth Peak"} location={"Salt Lake City, UT"} /> |
| 147.1800 | 147.7800 | Alta, UT | Hidden Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.180"} input={"147.780"} system={"intertie"} name={"Hidden Peak"} location={"Alta, UT"} /> |
| 145.2700 | 144.6700 | Brighton, UT | Scott Hill | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.270"} input={"144.670"} system={"intertie"} name={"Scott Hill"} location={"Brighton, UT"} /> |
| 145.2100 | 144.6100 | Salt Lake City, UT | Ensign Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.210"} input={"144.610"} system={"intertie"} name={"Ensign Peak"} location={"Salt Lake City, UT"} /> |
| 449.4000 | 444.4000 | Salt Lake City, UT | Ensign Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"449.400"} input={"444.400"} system={"intertie"} name={"Ensign Peak"} location={"Salt Lake City, UT"} /> |
| 449.5750 | 444.5750 | Orem, UT | Orem | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"449.575"} input={"444.575"} system={"intertie"} name={"Orem"} location={"Orem, UT"} /> |
| 145.3500 | 144.7500 | Morgan, UT | Morgan | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.350"} input={"144.750"} system={"intertie"} name={"Morgan"} location={"Morgan, UT"} /> |
| 145.4900 | 144.8900 | Ogden, UT | Promontory Point | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.490"} input={"144.890"} system={"intertie"} name={"Promontory Point"} location={"Ogden, UT"} /> |
| 147.0200 | 147.6200 | Garden City, UT | Bear Lake | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.020"} input={"147.620"} system={"intertie"} name={"Bear Lake"} location={"Garden City, UT"} /> |
| 449.6500 | 444.6500 | Logan, UT | Mount Pisgah | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"449.650"} input={"444.650"} system={"intertie"} name={"Mount Pisgah"} location={"Logan, UT"} /> |
| 145.2700 | 144.6700 | Levan, UT | Levan Peak | Intermountain Intertie | 103.5 | <RepeaterMapLink frequency={"145.270"} input={"144.670"} system={"intertie"} name={"Levan Peak"} location={"Levan, UT"} /> |
| 147.1200 | 147.7200 | Castle Dale, UT | Cedar Mountain | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.120"} input={"147.720"} system={"intertie"} name={"Cedar Mountain"} location={"Castle Dale, UT"} /> |
| 146.8400 | 146.2400 | Monroe, UT | Monroe Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.840"} input={"146.240"} system={"intertie"} name={"Monroe Peak"} location={"Monroe, UT"} /> |
| 146.9400 | 146.3400 | Milford, UT | Frisco Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.940"} input={"146.340"} system={"intertie"} name={"Frisco Peak"} location={"Milford, UT"} /> |
| 146.8000 | 146.2000 | Cedar City, UT | Blowhard Mountain | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.800"} input={"146.200"} system={"intertie"} name={"Blowhard Mountain"} location={"Cedar City, UT"} /> |
| 147.2000 | 147.8000 | Hatch, UT | Tod's Junction | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.200"} input={"147.800"} system={"intertie"} name={"Tod's Junction"} location={"Hatch, UT"} /> |
| 146.8200 | 146.2200 | St. George, UT | Utah Hill | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.820"} input={"146.220"} system={"intertie"} name={"Utah Hill"} location={"St. George, UT"} /> |
| 448.6000 | 443.6000 | Page, AZ | Navajo Mountain | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"448.600"} input={"443.600"} system={"intertie"} name={"Navajo Mountain"} location={"Page, AZ"} /> |
| 447.2250 | 442.2250 | Malad, ID | Malad | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"447.225"} input={"442.225"} system={"intertie"} name={"Malad"} location={"Malad, ID"} /> |
| 146.8500 | 146.2500 | Arco, ID | Jumpoff Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.850"} input={"146.250"} system={"intertie"} name={"Jumpoff Peak"} location={"Arco, ID"} /> |
| 145.2300 | 144.6300 | West Yellowstone, MT | Sawtell Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.230"} input={"144.630"} system={"intertie"} name={"Sawtell Peak"} location={"West Yellowstone, MT"} /> |
| 145.2100 | 144.6100 | Lava Hot Springs, ID | Sedgwick Peak | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.210"} input={"144.610"} system={"intertie"} name={"Sedgwick Peak"} location={"Lava Hot Springs, ID"} /> |
| 145.2700 | 144.6700 | Burley, ID | Mount Harrison | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.270"} input={"144.670"} system={"intertie"} name={"Mount Harrison"} location={"Burley, ID"} /> |
| 145.1500 | 144.5500 | Mountain Home, ID | Mountain Home | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.150"} input={"144.550"} system={"intertie"} name={"Mountain Home"} location={"Mountain Home, ID"} /> |
| 145.1300 | 144.5300 | Boise, ID | Shafer Butte | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"145.130"} input={"144.530"} system={"intertie"} name={"Shafer Butte"} location={"Boise, ID"} /> |
| 146.6600 | 146.0600 | Cascade, ID | Snowbank Mountain | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.660"} input={"146.060"} system={"intertie"} name={"Snowbank Mountain"} location={"Cascade, ID"} /> |
| 147.3000 | 147.9000 | Jacob Lake, AZ | Jacob Lake | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.300"} input={"147.900"} system={"intertie"} name={"Jacob Lake"} location={"Jacob Lake, AZ"} /> |
| 448.8750 | 443.8750 | Flagstaff, AZ | Mount Eldon | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"448.875"} input={"443.875"} system={"intertie"} name={"Mount Eldon"} location={"Flagstaff, AZ"} /> |
| 449.1750 | 444.1750 | Prescott, AZ | Tower Mountain | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"449.175"} input={"444.175"} system={"intertie"} name={"Tower Mountain"} location={"Prescott, AZ"} /> |
| 442.2750 | 447.2750 | Buckeye, AZ | White Tanks | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"442.275"} input={"447.275"} system={"intertie"} name={"White Tanks"} location={"Buckeye, AZ"} /> |
| 441.6250 | 446.6250 | Scottsdale, AZ | Scottsdale Airpark | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"441.625"} input={"446.625"} system={"intertie"} name={"Scottsdale Airpark"} location={"Scottsdale, AZ"} /> |
| 147.3800 | 147.9800 | Three Forks, MT | Cardwell / Three Forks | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.380"} input={"147.980"} system={"intertie"} name={"Cardwell / Three Forks"} location={"Three Forks, MT"} /> |
| 146.8800 | 146.2800 | Las Vegas, NV | Potosi Mountain | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.880"} input={"146.280"} system={"intertie"} name={"Potosi Mountain"} location={"Las Vegas, NV"} /> |
| 147.1000 | 147.7000 | Ontario, OR | Malheur Butte | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"147.100"} input={"147.700"} system={"intertie"} name={"Malheur Butte"} location={"Ontario, OR"} /> |
| 146.8600 | 146.2600 | Evanston, WY | Medicine Butte | Intermountain Intertie | 100.0 | <RepeaterMapLink frequency={"146.860"} input={"146.260"} system={"intertie"} name={"Medicine Butte"} location={"Evanston, WY"} /> |
 
</div>
</details>
 
 
## Local Frequencies
 
These tables distinguish voice simplex, digital channels and historical group uses in Utah. Frequencies are shared; follow the [Utah band plan](https://utahvhfs.org/bandplan1.html) and current operator guidance.
 
<RepeaterJumpCards
  cards={[
    {
      id: 'two-meter-simplex',
      title: '2-Meter',
      subtitle: '34 voice / specialized listings',
    },
    {
      id: 'six-meter-simplex',
      title: '6-Meter',
      subtitle: '2 frequencies',
    },
    {
      id: 'other-simplex',
      title: 'Other',
      subtitle: 'Calling & group uses',
    },
  ]}
/>
 
<style>{`
.repeater-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  margin: 1.5rem 0 2rem;
}
 
.repeater-summary-card {
  border: 1px solid var(--ifm-color-emphasis-300);
  border-left: 6px solid var(--ifm-color-primary);
  border-radius: 12px;
  padding: 1rem;
  background: var(--ifm-background-surface-color);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}
 
.repeater-summary-card strong {
  display: block;
  color: var(--ifm-color-primary-darkest);
  font-size: 1rem;
}
 
.repeater-summary-card span {
  display: block;
  margin-top: 0.25rem;
  color: var(--ifm-color-emphasis-700);
}
 
.repeater-section {
  margin: 1rem 0;
  border: 1px solid var(--ifm-color-emphasis-300);
  border-radius: 12px;
  background: var(--ifm-background-surface-color);
  overflow: hidden;
}
 
.repeater-section summary {
  cursor: pointer;
  padding: 1rem 1.25rem;
  font-weight: 800;
  color: var(--ifm-color-primary-darkest);
  background: var(--ifm-color-emphasis-100);
}
 
.repeater-table-wrap {
  overflow-x: auto;
  padding: 0 1rem 1rem;
}
 
.repeater-table-wrap table {
  min-width: 700px;
  width: 100%;
}
`}</style>
 
<details id="two-meter-simplex" className="repeater-section">
<summary>2-Meter Simplex Frequencies (34)</summary>

<div className="repeater-table-wrap">

Reported group uses include historical listings; current activity is not confirmed for every group. Listen before transmitting.

| Frequency (MHz) | Reported Use | Other Reported Use | Additional Use |
| ---: | --- | --- | --- |
| 145.5100 | Cache County ARES | Packet Group (Salt Lake City) | — |
| 145.5300 | Salt Lake County ARES | — | — |
| 145.5500 | Weber County ARES | — | — |
| 145.5700 | Davis County ARES | — | — |
| 145.5900 | ERC North | ERC South | — |
| 145.6100 | Foothill MARA | Various ERC | — |
| 145.6300 | Utah County ARES | TERT | — |
| 145.6500 | Weber County ARES | — | — |
| 145.6700 | Salt Lake/Tooele County MARA | — | — |
| 145.6900 | Salt Lake/Tooele County MARA | — | — |
| 145.7100 | Experimental simplex / RMRA (historical) | — | Specialized use; verify before use |
| 145.7300 | Wasatch Front ATV Intercom | Tooele County ARES | — |
| 145.7500 | Davis County ARES | — | — |
| 145.7700 | C.S.E.R.G. | — | — |
| 145.7900 | Utah County South MARA | Lone Peak ARC (formerly Highland ARC) | — |
| 146.4200 | Salt Lake County ARES | Cache County ERC | — |
| 146.4400 | R.A.C.E.S. | Morgan County ARES | CUARC |
| 146.4600 | UCARES auxiliary voice | Various ERC | — |
| 146.4800 | Box Elder County ARES | Utah Valley University (UVU) | — |
| 146.5000 | Salt Lake County ARES | — | — |
| 146.5200 | National FM simplex calling | Cache County ARES | — |
| 146.5400 | Cache & Rich County MARA | Utah County South MARA | — |
| 146.5600 | Cache County ARES | Weber County ARES | Various ERC |
| 146.5800 | Weber County ARES | K7HLR Code Practice | — |
| 147.4000 | R.A.C.E.S. | — | — |
| 147.4200 | Davis County ARES | Davis County ARC | — |
| 147.4400 | Salt Lake/Tooele County MARA | ERC North | Various ERC |
| 147.4600 | Salt Lake County ARES | — | — |
| 147.4800 | Tooele County ARES | ERC North | — |
| 147.5000 | Morgan County ARES | Salt Lake County ARES | — |
| 147.5200 | Cache County ARES | ERC Central | ERC South |
| 147.5400 | Salt Lake County ARES | — | — |
| 147.5600 | ERC Central | Various ERC | — |
| 147.5800 | Weber County ARES | CUARC | — |

**Specialized or conditional uses — not general-purpose channels**

| Frequency (MHz) | Reported Use | Condition |
| ---: | --- | --- |
| 145.3100 | Historical MARA use; repeater output | Not general-purpose simplex |
| 146.6000 | Historical ERC North use; possible translator output | Verify with coordinator |
| 147.3400 | UCARES staffing / training net | Only during designated simplex operation; repeater disabled during training |
| 147.4500 | Malad Pass remote base | Not general-purpose simplex |
| 147.6000 | Historical regional group use | Repeater input elsewhere; verify local plan |

**Digital and packet channels — not voice simplex**

| Frequency (MHz) | Reported Use |
| ---: | --- |
| 144.3900 | National APRS |
| 144.9100 | Rural Wasatch Front Packet (AX.25) |
| 144.9300 | Utah County Packet |
| 144.9500 | Salt Lake County Packet; UCARES WA7FFM-11 VARA FM gateway, West Mountain |
| 144.9700 | Davis/Weber/Box Elder Counties Packet |
| 144.9900 | Rural Wasatch Front Packet (TCP/IP) |
| 145.0100 | Statewide Packet (not for metro-area users) |
| 145.0300 | Utah County Packet; UCARES K7UCS-10 VARA FM gateway, County EOC |
| 145.0500 | Salt Lake County Packet (AX.25, MSYS) |
| 145.0700 | Davis/Weber/Box Elder Counties Packet (AX.25, MSYS) |
| 145.0900 | Tooele/Weber Counties Packet |

</div>
</details>
 
<details id="six-meter-simplex" className="repeater-section">
<summary>6-Meter Simplex Frequencies (2)</summary>

<div className="repeater-table-wrap">

| Frequency (MHz) | Use |
| ---: | --- |
| 52.5250 | Primary FM simplex calling |
| 52.5400 | Secondary FM simplex |

</div>
</details>
 
<details id="other-simplex" className="repeater-section">
<summary>Other Simplex & Reported Group Uses</summary>
 
<div className="repeater-table-wrap">
 
| Band | Primary | Secondary 1 | Secondary 2 |
|---|---:|---:|---:|
| 10 Meters | 29.6000 | — | — |
| 6 Meters | 52.5250 | 52.5400 | — |
| 2 Meters | 146.5200 | 146.5400 | 146.5600 |
| 222 MHz | 223.5000 | — | — |
| 70 cm (Analog) | 446.0000 | 446.5000 | — |
| 70 cm (D-STAR; verify local use) | 438.5000 | 438.5125 | — |
| 70 cm (D-STAR hotspot / dongle) | 438.5250 | — | — |
| 23 cm | 1294.5000 | — | — |
| 13 cm | 2305.2000 | — | — |
 
| Organization / Use | Reported Primary | Secondary 1 | Secondary 2 | Secondary 3 | Secondary 4 | Secondary 5 |
|---|---:|---:|---:|---:|---:|---:|
| **R.A.C.E.S.** | 146.4400 | 147.4000 | — | — | — | — |
| **Box Elder County ARES** | 146.4800 | 147.6000* | — | — | — | — |
| **Cache County ARES** | 147.5200 | 146.5200 | 146.5600 | 145.5100 | — | — |
| **Davis County ARES** | 147.4200 | 145.5700 | 145.7500 | — | — | — |
| **Morgan County ARES** | 147.5000 | 146.4400 | — | — | — | — |
| **Salt Lake County ARES** | 147.5400 | 145.5300 | 146.4200 | 146.5000 | 147.4600 | 147.5000 |
| **Tooele County ARES** | 145.7300 | 147.4800 | — | — | — | — |
| **Utah County ARES** | 146.4600 | 145.6300 | — | — | — | — |
| **Weber County ARES** | 146.5800 | 145.6500 | 147.5800 | 145.5500 | 146.5600 | — |
| **TERT** | 145.6300 | — | — | — | — | — |
| **Cache/Rich County MARA** | 146.5400 | — | — | — | — | — |
| **Salt Lake/Tooele County MARA** | 145.6900 | 145.3100* | 145.6700 | — | — | — |
| **Utah County South MARA** | 146.5400 | 145.7900 | — | — | — | — |
| **Foothill MARA** | 145.6100 | — | — | — | — | — |
| **ERC North** | 145.5900 | 147.4800 | 147.4400 | 146.6000 | — | — |
| **ERC Central** | 147.5600 | 147.5200 | — | — | — | — |
| **ERC South** | 145.5900 | 147.5200 | — | — | — | — |
| **ERC – Pole Canyon** | 147.6000* | — | — | — | — | — |
| **National Simplex** | 146.5200 | — | — | — | — | — |
| **C.S.E.R.G.** | 145.7700 | — | — | — | — | — |
| **Code Practice** | 146.5800 | — | — | — | — | — |
| **Utah DX Association** | 147.6000* | — | — | — | — | — |
| **Lone Peak ARC** | 145.7900 | — | — | — | — | — |
| **Council of Utah Amateur Radio Clubs (CUARC)** | 146.4400 | 147.5800 | — | — | — | — |
| **Utah Valley University (UVU)** | 146.4800 | — | — | — | — | — |
| **Experimental Simplex** | 145.7100& | — | — | — | — | — |
| **Wasatch Front ATV Intercom** | 145.7300 | — | — | — | — | — |
| **Malad Pass Remote Base** | 147.4500@ | — | — | — | — | — |
| **RMRA Emergency Monitoring Network** | 145.7100& | — | — | — | — | — |
 
**Notes**
 
- **\*** Historical exceptions: 145.3100 MHz is a repeater output in parts of Utah; 147.6000 MHz is a repeater input in other areas. Verify local conditions before use.
- **@** Malad Pass Remote Base.
- **&** Experimental simplex / RMRA Emergency Monitoring Network.
- Use the local band plan for voice simplex; do not use repeater or packet channels for routine voice contacts. Group listings may be historical.
 
</div>
</details>
 
## Interactive Repeater Map
 
Explore local repeaters on an interactive map.
 
> 📍 **[Open the Interactive Repeater Map](/repeater-map)**
 
The interactive map allows you to:
- View repeater locations.
- Click markers for repeater details.
- Visualize repeater distribution throughout Utah Valley.
 
---

## Emergency Interoperability
 
<div className="radio-nifog-card">
  <div className="radio-nifog-card__heading">
    <span className="radio-nifog-card__icon" aria-hidden="true">NIFOG</span>
    <div>
      <h3>National Interoperability Field Operations Guide (NIFOG)</h3>
      <span>CISA · Version 2.02 (December 2024)</span>
    </div>
  </div>
  <p>The NIFOG is a reference book that helps emergency responders from different organizations communicate by radio when they work together.</p>
  <p>It lists common interoperability channel names, frequencies, and technical information that can help communications personnel coordinate during major incidents.</p>
  <h4>What can you find in it?</h4>
  <ul>
    <li>Common VHF, UHF, and 700/800 MHz interoperability channels</li>
    <li>Radio channel names and programming references</li>
    <li>Information for planning communications between responding agencies</li>
  </ul>
  <p className="radio-nifog-card__note"><strong>Important:</strong> The NIFOG is a reference, not permission to transmit. Use these channels only with appropriate authorization and operational direction.</p>
  <div className="radio-nifog-card__actions">
    <a className="radio-frequency-button" href="https://www.cisa.gov/sites/default/files/2024-12/NIFOG%202.02_508%20FINAL%20VERSION%2012%2003%202024.pdf" target="_blank" rel="noopener noreferrer"><Download size={17} aria-hidden="true" /> Open NIFOG 2.02 (PDF)</a>
    <a className="radio-frequency-button radio-nifog-card__secondary-button" href="https://www.cisa.gov/safecom/field-operations-guides" target="_blank" rel="noopener noreferrer">CISA publications <ExternalLink size={15} aria-hidden="true" /></a>
  </div>
</div>

