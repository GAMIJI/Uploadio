const GA_MEASUREMENT_ID = 'G-LXMJ8EGPZ4';

let gaPromise = null;
let initialized = false;

/**
 * Lazily loads and initializes react-ga4 once.
 * Keeps initial bundle and cold-start TBT unaffected.
 */
export const ensureGA = () => {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!gaPromise) {
    gaPromise = import('react-ga4')
      .then(({ default: ReactGA }) => {
        if (!initialized) {
          ReactGA.initialize(GA_MEASUREMENT_ID);
          initialized = true;
        }
        return ReactGA;
      })
      .catch(() => null);
  }
  return gaPromise;
};

export const initGA = (sendInitialPageView = true) => {
  ensureGA().then((ReactGA) => {
    if (ReactGA && sendInitialPageView) {
      ReactGA.send({
        hitType: 'pageview',
        page: window.location.pathname + window.location.search,
      });
    }
  });
};

export const trackPageView = (page) => {
  ensureGA().then((ReactGA) => {
    if (ReactGA) {
      ReactGA.send({ hitType: 'pageview', page });
    }
  });
};

export const trackEvent = (eventName, params = {}) => {
  ensureGA().then((ReactGA) => {
    if (ReactGA) {
      ReactGA.event(eventName, params);
    }
  });
};
