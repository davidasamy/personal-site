import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import Work from './pages/Work'
import Life from './pages/Life'
import './App.css'

function App() {
  return (
    <Router>
      <nav className="main-nav">
        <h1 className="site-title">David Samy</h1>
        <div className="nav-links">
          <Link to="/">main</Link>
          <Link to="/Work">work</Link>
          <Link to="/Life">life</Link>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/Work" element={<Work />} />
        <Route path="/Life" element={<Life />} />
      </Routes>
    </Router>
  )
}

export default App
