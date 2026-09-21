/**
 * Launch animation: the Kinplay blob sways left and right twice, then the dot drops in from the
 * top and settles in the middle. Pure CSS (see the `splash` block in globals.css), so it needs no
 * JavaScript to play or to disappear. The root layout's init script hides it after the first
 * visit of a session. The page underneath is still server-rendered, so crawlers see it.
 */
export default function Splash() {
  return (
    <div className="kp-splash" aria-hidden="true">
      <div className="kp-splash__logo">
        <div className="kp-splash__bump">
          <div className="kp-splash__pair">
            <span className="kp-splash__blob kp-splash__blob--lav" />
            <span className="kp-splash__blob kp-splash__blob--pink" />
          </div>
          <span className="kp-splash__dot" />
        </div>
      </div>
    </div>
  );
}
