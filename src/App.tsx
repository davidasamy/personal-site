import { useEffect } from 'react'
import './App.css'
import { reportVisitorVisit } from './visitorReport'

function App() {
  useEffect(() => {
    void reportVisitorVisit()
  }, [])

  return (
    <main className="page">
      <section className="bio">
        <p>
          Hi, I'm David. I'm from San Diego and attend the University of Washington.
          <span className="break" />
          I like to create powerful tools to solve interesting problems. I will be at Palantir in
          Summer 2026, and **** in Fall 2026. I previously worked on projects at Google, Salk Institute and Bing Brunton
          lab at UW.
          <span className="break" />
          Reach out to me
          at davidasamy@gmail.com.{' '}
        </p>
      </section>
    </main>
  )
}

export default App
