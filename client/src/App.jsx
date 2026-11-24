import { useEffect, useState } from "react";

function App() {
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    fetch("http://localhost:5000/api/health")
      .then((res) => res.json())
      .then((data) => setMessage(data.message))
      .catch(() => setMessage("Could not reach backend"));
  }, []);

  return (
    <div style={{ padding: 40 }}>
      <h1>Placement Prep Platform</h1>
      <p>{message}</p>
    </div>
  );
}

export default App;