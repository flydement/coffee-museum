const motifs: Record<string, string> = {
  'morning-floral': 'M3 19h26M6 23h20M11 27h10M9 19a7 7 0 0 1 14 0M16 3v5M5 8l3 3M27 8l-3 3M3 14l2 1M29 14l-2 1',
  'afternoon-velvet': 'M4 12h19v4a9 9 0 0 1-9 9h-1a9 9 0 0 1-9-9zM23 13h2a4 4 0 0 1 0 8h-3M3 28h24M10 9c3-3-3-3 0-6M16 9c3-3-3-3 0-6',
  'summer-iced': 'M7 10h18l-3 18H10zM17 16l5-12h6M9 18q4-3 7 0t7 0M12 10a5 5 0 1 0-5 5',
  'rainy-study': 'M4 8q6-2 12 2 6-4 12-2v17q-6-2-12 2-6-4-12-2zM16 10v17M8 13l4 1M8 17l4 1M20 14l4-1M20 18l4-1',
  'evening-barrel': 'M8 4h16l2 8a10 10 0 0 1-20 0zM7 12q5-3 9 0t9 0M16 22v6M10 28h12',
  'dessert-moment': 'M4 15h24a12 10 0 0 1-24 0zM16 25v4M10 29h12M8 15a8 8 0 0 1 16 0M16 7q0-4 5-5M12 12l1-1',
  'heritage-ceremony': 'M8 4h16l-2 10H10zM12 14v4a7 6 0 1 0 8 0v-4M10 23h12M6 30h20M6 4h20M10 10h12',
  'citrus-vitality': 'M27 18a11 11 0 1 1-22 0 11 11 0 1 1 22 0M16 10v16M8 18h16M10 12l12 12M10 24l12-12M16 7Q19 1 26 3Q23 7 16 7Z',
}

export function ScenarioIcon({ id }: { id: string }) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={motifs[id]} />
    </svg>
  )
}
