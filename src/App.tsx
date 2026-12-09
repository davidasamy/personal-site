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
          I like to solve interesting problems. I was previously at Palantir in
          Summer 2026, and Uber in Fall 2026. Before that I worked on projects at Google, Salk Institute and Bing Brunton
          lab at UW.
          <span className="break" />
          Reach out to me
          at dsamy [at] uw [dot] edu.{' '}
        </p>
      </section>
    </main>
  )
}

export default App
