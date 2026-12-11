import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div>
      <h1>We can’t find that page</h1>
      <p>The link may be broken, or the page may have moved.</p>
      <Link className="btn" to="/">Go to the home page</Link>
    </div>
  );
}
