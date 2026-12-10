import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {CalendarDays, Clock3, MapPin, RadioTower} from 'lucide-react';
import {events, getUpcomingEvents} from '../data/events';

export function NextInterfaceMeeting() {
  const base = useBaseUrl('/');
  const event = getUpcomingEvents(events.filter(e => e.type === 'interface'))[0];
  if (!event) return <p>No upcoming Interface Meeting has been scheduled.</p>;
  const date = new Date(event.date + 'T12:00:00Z');
  const dateLabel = date.toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric', timeZone:'UTC'});
  const month = date.toLocaleDateString('en-US', {month:'long', timeZone:'UTC'}).toLowerCase();
  const formatTime = value => {
    if (!value) return '';
    const [h, m] = value.split(':').map(Number);
    return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${h < 12 ? 'AM' : 'PM'}`;
  };
  const start = formatTime(event.startTime);
  const end = formatTime(event.endTime);
  const time = start && end ? `${start.slice(-2) === end.slice(-2) ? start.slice(0,-3) : start}–${end}` : start || end || 'Time TBD';
  const addresses = {'Provo Fire Station 22':'2737 N Canyon Road, Provo, UT','Quail Orchard Park':'522 E 3900 N, Provo, UT'};
  const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addresses[event.location] || event.location || 'Provo, UT');
  const calendar = base + `calendar/pact-interface-${month}-${date.getUTCFullYear()}.ics`;
  return <>
    <div className="pact-interface-next">
      <div className="pact-interface-next-header">
        <CalendarDays size={20} strokeWidth={2} aria-hidden="true" />
        <span>NEXT INTERFACE MEETING</span>
      </div>
      <div className="pact-interface-next-body">
        <div className="pact-interface-next-date">
          <h2>{dateLabel}</h2>
          <div className="pact-interface-next-time">
            <Clock3 size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>{time} · Mountain Time</span>
          </div>
        </div>
        <div className="pact-interface-next-grid">
          <div className="pact-interface-info-card">
            <div className="pact-interface-info-label"><MapPin size={16} strokeWidth={2} aria-hidden="true" /><span>LOCATION</span></div>
            {event.location ? <a href={map} target="_blank" rel="noopener noreferrer">{event.location === 'Provo Fire Station 22' ? 'Fire Station 22' : event.location}</a> : <strong>TBD</strong>}
          </div>
          <div className="pact-interface-info-card">
            <div className="pact-interface-info-label"><RadioTower size={16} strokeWidth={2} aria-hidden="true" /><span>TRAINING TOPIC</span></div>
            <strong>{event.trainingTopic || (event.description === 'Training topic to be determined.' ? 'TBD' : event.description) || 'TBD'}</strong>
          </div>
        </div>
      </div>
    </div>
    <div className="pact-interface-next-action">
      <a className="pact-primary-button" href={calendar} download><CalendarDays size={18} strokeWidth={2} aria-hidden="true" /><span>ADD TO CALENDAR</span></a>
    </div>
  </>;
}

