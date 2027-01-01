import { useEffect } from 'react'
import { Nav } from './components/Nav'
import { Bubbles } from './components/Bubbles'
import { CodeRain } from './components/CodeRain'
import { Footer } from './components/Footer'
import { MobileActionBar } from './components/MobileActionBar'
import { Hero } from './components/sections/Hero'
import { About } from './components/sections/About'
import { Projects } from './components/sections/Projects'
import { Trajectory } from './components/sections/Trajectory'
import { Stack } from './components/sections/Stack'
import { AIFirst } from './components/sections/AIFirst'
import { Credentials } from './components/sections/Credentials'
import { Contact } from './components/sections/Contact'

export default function App() {
  // A loop in a section nobody is looking at still wakes the main thread on every
  // frame, all page long. Sections out of view are marked and CSS holds their loops.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute('data-away', !e.isIntersecting)
    })
    document.querySelectorAll('main > section').forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [])

  return (
    <>
      <a href="#about" className="skip-link">
        Skip to content
      </a>
      <Bubbles />
      <CodeRain />
      <Nav />
      <main>
        <Hero />
        <About />
        <Projects />
        <Trajectory />
        <Stack />
        <AIFirst />
        <Credentials />
        <Contact />
      </main>
      <Footer />
      <MobileActionBar />
    </>
  )
}
