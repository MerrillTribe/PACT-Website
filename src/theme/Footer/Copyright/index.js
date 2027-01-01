import React, {useState, useEffect} from 'react';
import Copyright from '@theme-original/Footer/Copyright';

export default function CopyrightWrapper(props) {
  const [year, setYear] = useState(null);

  useEffect(() => {
    const updateYear = () => {
      setYear(new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Denver',
        year: 'numeric',
      }).format(new Date()));
    };

    updateYear();
    const timer = setInterval(updateYear, 1000);

    return () => clearInterval(timer);
  }, []);

  const copyright = year
    ? props.copyright.replace(/\b(19|20)\d{2}\b/, year)
    : props.copyright;

  return <Copyright {...props} copyright={copyright} />;
}
