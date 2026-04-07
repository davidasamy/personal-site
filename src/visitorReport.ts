type VisitorReport = {
  visitId: string
  occurredAt: string
  path: string
  title: string
  referrer: string | null
  language: string
  timeZone: string
  screen: {
    width: number
    height: number
  }
  viewport: {
    width: number
    height: number
  }
}

function buildVisitorReport(): VisitorReport {
  return {
    visitId: crypto.randomUUID(),
    occurredAt: new Date().toISOString(),
    path: window.location.pathname,
    title: document.title,
    referrer: document.referrer || null,
    language: navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: {
      width: window.screen.width,
      height: window.screen.height,
    },
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
    },
  }
}

async function postVisitorReport(report: VisitorReport) {
  const body = JSON.stringify(report)

  await fetch('/api/visitor-report', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body,
    keepalive: true,
  })
}

export async function reportVisitorVisit() {
  const report = buildVisitorReport()

  try {
    await postVisitorReport(report)
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Visitor reporting failed.', error)
    }
  }
}
