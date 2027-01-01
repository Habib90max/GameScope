import ReactMarkdown from 'react-markdown'
import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts'
import './App.css'
import './Assistant.css'

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')

const COLORS = ['#a78bfa', '#c4f05b', '#fb923c', '#38bdf8']

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [summary, setSummary] = useState(null)
  const [genreData, setGenreData] = useState([])
  const [platformData, setPlatformData] = useState([])
  const [yearData, setYearData] = useState([])
  const [regionalData, setRegionalData] = useState([])
  const [publisherData, setPublisherData] = useState([])
  const [games, setGames] = useState([])
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
const [selectedGenre, setSelectedGenre] = useState('')
const [selectedPlatform, setSelectedPlatform] = useState('')
const [selectedYear, setSelectedYear] = useState('')
const [page, setPage] = useState(1)
const [exploreData, setExploreData] = useState([])
const [totalGames, setTotalGames] = useState(0)
const [totalPages, setTotalPages] = useState(1)
const [filterOptions, setFilterOptions] = useState({
  genres: [],
  platforms: [],
  years: []
})
const [exploreLoading, setExploreLoading] = useState(false)
const [sortBy, setSortBy] = useState('Global_Sales')
const [sortOrder, setSortOrder] = useState('desc')
// Prediction workspace
const [predictionInput, setPredictionInput] = useState({
  Platform: '',
  Year_of_Release: '',
  Genre: '',
  Publisher: ''
})

const [prediction, setPrediction] = useState(null)
const [predictionLoading, setPredictionLoading] = useState(false)
const [predictionError, setPredictionError] = useState('')

// GameScope AI assistant
const [assistantQuestion, setAssistantQuestion] = useState('')
const [assistantMessages, setAssistantMessages] = useState([])
const [assistantLoading, setAssistantLoading] = useState(false)
const [assistantError, setAssistantError] = useState('')


  useEffect(() => {
    async function loadDashboard() {
      try {
        const endpoints = [
          '/data/summary',
          '/analytics/sales-by-genre',
          '/analytics/sales-by-platform',
          '/analytics/sales-by-year',
          '/analytics/regional-sales',
          '/analytics/top-publishers',
          '/analytics/top-games'
        ]

        const responses = await Promise.all(
          endpoints.map(endpoint => fetch(`${API}${endpoint}`))
        )

        if (responses.some(response => !response.ok)) {
          throw new Error('Unable to load dashboard data.')
        }

        const [
          summaryData, genre, platform, yearly,
          regional, publishers, topGames
        ] = await Promise.all(responses.map(response => response.json()))

        setSummary(summaryData)
        setGenreData(genre.genres.map((name, i) => ({
          name, sales: genre.sales[i]
        })))
        setPlatformData(platform.platforms.slice(0, 10).map((name, i) => ({
          name, sales: platform.sales[i]
        })))
        setYearData(yearly.years.map((year, i) => ({
          year, sales: yearly.sales[i]
        })))
        setRegionalData(regional.regions.map((name, i) => ({
          name, sales: regional.sales[i]
        })))
        setPublisherData(publishers.publishers.map((name, i) => ({
          name, sales: publishers.sales[i]
        })))
        setGames(topGames.games)
      } catch (err) {
        setError(err.message)
      }
    }

    loadDashboard()
  }, [])

useEffect(() => {
  fetch(`${API}/data/filter-options`)
    .then(response => response.json())
    .then(data => setFilterOptions(data))
    .catch(err => console.error('Filter options error:', err))
}, [])

useEffect(() => {
  async function fetchGames() {
    setExploreLoading(true)

    try {
      const params = new URLSearchParams({
  search,
  genre: selectedGenre,
  platform: selectedPlatform,
  page: String(page),
  page_size: '20',
  sort_by: sortBy,
sort_order: sortOrder
})

if (selectedYear) {
  params.append('year', selectedYear)
}

      const response = await fetch(`${API}/data/games?${params}`)

      if (!response.ok) {
        throw new Error('Could not load games')
      }

      const data = await response.json()

      setExploreData(data.games)
      setTotalGames(data.total)
      setTotalPages(Math.max(data.total_pages, 1))
    } catch (err) {
      console.error(err)
    } finally {
      setExploreLoading(false)
    }
  }

  fetchGames()
}, [search, selectedGenre, selectedPlatform, selectedYear, page,sortBy, sortOrder])


  const formatSales = value =>
    `${Number(value).toLocaleString()}M`

const handlePrediction = async (e) => {
  e.preventDefault()

  setPredictionLoading(true)
  setPrediction(null)
  setPredictionError('')

  try {
    const response = await fetch(`${API}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        Platform: predictionInput.Platform,
        Year_of_Release: Number(predictionInput.Year_of_Release),
        Genre: predictionInput.Genre,
        Publisher: predictionInput.Publisher
      })
    })

    if (!response.ok) {
      throw new Error('Prediction failed. Please check your inputs.')
    }

    const data = await response.json()
    setPrediction(data.predicted_global_sales)

  } catch (err) {
    setPredictionError(err.message)
  } finally {
    setPredictionLoading(false)
  }
}  
  
const handleAssistantSubmit = async (e) => {
  e.preventDefault()

  const question = assistantQuestion.trim()

  if (!question || assistantLoading) return

  setAssistantMessages(current => [
    ...current,
    { role: 'user', content: question }
  ])
  setAssistantQuestion('')
  setAssistantLoading(true)
  setAssistantError('')

  try {
    const response = await fetch(`${API}/assistant/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    })

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('The assistant service is unavailable.')
      }

      if (response.status >= 500) {
        throw new Error('The AI service is temporarily unavailable. Please try again later.')
      }

      throw new Error('Your question could not be processed. Please try again.')
    }

    let data

    try {
      data = await response.json()
    } catch {
      throw new Error('The server returned an invalid response. Please try again.')
    }

    if (!data.answer || typeof data.answer !== 'string') {
      throw new Error('The assistant returned an empty response. Please try again.')
    }

    setAssistantMessages(current => [
      ...current,
      {
        role: 'assistant',
        content: data.answer,
        sources: Array.isArray(data.sources) ? data.sources : []
      }
    ])

  } catch (err) {
    if (err instanceof TypeError) {
      setAssistantError('Cannot connect to GameScope AI. Please check that the backend server is running.')
    } else {
      setAssistantError(err.message || 'Something went wrong. Please try again.')
    }
  } finally {
    setAssistantLoading(false)
  }
}


  const askSuggestedQuestion = (question) => {
    setAssistantQuestion(question)
    document.getElementById('assistant-input')?.focus()
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <button
  className="sidebar-close"
  type="button"
  onClick={() => setSidebarOpen(false)}
  aria-label="Close sidebar"
>
  ✕
</button>
        <div className="brand">
          <div className="brand-icon">G</div>
          <div>
            <h2>GameScope</h2>
            <span>MARKET OBSERVATORY</span>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav className="navigation">
  <a className="nav-link" href="#overview" onClick={() => setSidebarOpen(false)}>
    <span>◈</span> Overview
  </a>
  <a className="nav-link" href="#genres" onClick={() => setSidebarOpen(false)}>
    <span>▤</span> Genre Analysis
  </a>
  <a className="nav-link" href="#platforms" onClick={() => setSidebarOpen(false)}>
    <span>▣</span> Platforms
  </a>
  <a className="nav-link" href="#timeline" onClick={() => setSidebarOpen(false)}>
    <span>⌁</span> Market Timeline
  </a>
  <a className="nav-link" href="#publishers" onClick={() => setSidebarOpen(false)}>
    <span>♛</span> Publishers
  </a>
  <a className="nav-link" href="#games" onClick={() => setSidebarOpen(false)}>
    <span>▦</span> Top Games
  </a>
  <a className="nav-link" href="#explore" onClick={() => setSidebarOpen(false)}>
    <span>⌕</span> Explore Data
  </a>
  <a className="nav-link" href="#predictions" onClick={() => setSidebarOpen(false)}>
    <span>✳</span> Predictions
  </a>
  <a className="nav-link" href="#assistant" onClick={() => setSidebarOpen(false)}>
    <span>✧</span> AI Assistant
  </a>
</nav>

        <div className="sidebar-bottom">
          <div className="live-indicator">
            <span className="live-dot"></span>
            DATA CONNECTION
            <strong>LIVE</strong>
          </div>
          <p>Video Game Sales Dataset</p>
          <small>GameScope © 2027</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
  <div className="topbar-left">
    <button
      className="sidebar-toggle"
      type="button"
      onClick={() => setSidebarOpen(current => !current)}
      aria-label="Toggle navigation sidebar"
    >
      ☰
    </button>

    <div>
      <p className="eyebrow">DATA INTELLIGENCE / VIDEO GAMES</p>
      <h1>Market Overview<span>.</span></h1>
    </div>
  </div>

  <div className="topbar-right">
    <span className="period-tag">1980 — 2020</span>
    <div className="avatar">GS</div>
  </div>
</header>

        {error && <div className="error-message">{error}</div>}

        <section className="hero-panel" id="overview">
          <div className="hero-content">
            <span className="hero-tag">THE GAMING INDUSTRY, IN NUMBERS</span>
            <h2>Explore the<br />business of <em>gaming.</em></h2>
            <p>
              Discover the platforms, genres and publishers shaping
              the video game market through historical sales data.
            </p>
            <a href="#genres" className="hero-link">
              EXPLORE THE DATA <span>↗</span>
            </a>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="orbit orbit-three"></div>
            <div className="hero-symbol">G<span>+</span></div>
          </div>
          <div className="hero-number">
            <span>GLOBAL MARKET SALES</span>
            <strong>{summary ? `${summary.total_global_sales.toLocaleString()}M` : '—'}</strong>
            <small>Million units recorded</small>
          </div>
        </section>

        <section className="section-intro">
          <div>
            <span className="section-kicker">01 / MARKET SNAPSHOT</span>
            <h2>The numbers behind the industry</h2>
          </div>
          <p>Key indicators calculated from the complete dataset.</p>
        </section>

        <section className="stats-grid">
          <div className="stat-card stat-purple">
            <span className="stat-label">TOTAL GAMES</span>
            <div className="stat-value">
              {summary ? summary.total_games.toLocaleString() : '—'}
            </div>
            <span className="stat-foot">Recorded game titles</span>
            <span className="stat-decoration">01</span>
          </div>
          <div className="stat-card stat-lime">
            <span className="stat-label">PLATFORMS</span>
            <div className="stat-value">
              {summary ? summary.total_platforms : '—'}
            </div>
            <span className="stat-foot">Unique gaming platforms</span>
            <span className="stat-decoration">02</span>
          </div>
          <div className="stat-card stat-orange">
            <span className="stat-label">GENRES</span>
            <div className="stat-value">
              {summary ? summary.total_genres : '—'}
            </div>
            <span className="stat-foot">Distinct game categories</span>
            <span className="stat-decoration">03</span>
          </div>
          <div className="stat-card stat-blue">
            <span className="stat-label">PUBLISHERS</span>
            <div className="stat-value">
              {summary ? summary.total_publishers : '—'}
            </div>
            <span className="stat-foot">Companies in the dataset</span>
            <span className="stat-decoration">04</span>
          </div>
        </section>

        <section className="section-intro chart-intro" id="genres">
          <div>
            <span className="section-kicker">02 / CATEGORY PERFORMANCE</span>
            <h2>Genre battlefield</h2>
          </div>
          <p>Which categories generate the most global sales?</p>
        </section>

        <section className="chart-grid">
          <div className="panel genre-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">GLOBAL SALES</span>
                <h3>Sales by genre</h3>
              </div>
              <span className="panel-index">A / 01</span>
            </div>
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={genreData} layout="vertical" margin={{ left: 15, right: 25 }}>
                <CartesianGrid stroke="#292b37" horizontal={false} />
                <XAxis type="number" stroke="#77798b" tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" width={100} stroke="#b9bac7" tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip contentStyle={{ background: '#1b1c27', border: '1px solid #414253', borderRadius: '10px' }} formatter={value => [`${value}M`, 'Sales']} />
                <Bar dataKey="sales" fill="#a78bfa" radius={[0, 6, 6, 0]} barSize={17} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="panel regional-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">REGIONAL DISTRIBUTION</span>
                <h3>Where games sell</h3>
              </div>
              <span className="panel-index">A / 02</span>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie data={regionalData} dataKey="sales" nameKey="name" innerRadius={65} outerRadius={95} paddingAngle={4}>
                  {regionalData.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1b1c27', border: '1px solid #414253', borderRadius: '10px' }} formatter={value => [`${value}M`, 'Sales']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="region-legend">
              {regionalData.map((item, index) => (
                <div key={item.name}>
                  <span><i style={{ background: COLORS[index] }}></i>{item.name}</span>
                  <strong>{formatSales(item.sales)}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section-intro chart-intro" id="platforms">
          <div>
            <span className="section-kicker">03 / PLATFORM INTELLIGENCE</span>
            <h2>The platform arena</h2>
          </div>
          <p>Comparing the top ten platforms by total sales.</p>
        </section>

        <section className="panel wide-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">PLATFORM LEADERBOARD</span>
              <h3>Who dominates the market?</h3>
            </div>
            <span className="panel-index">B / 01</span>
          </div>
          <ResponsiveContainer width="100%" height={310}>
            <BarChart data={platformData} margin={{ top: 15, right: 20, left: 5, bottom: 5 }}>
              <CartesianGrid stroke="#292b37" vertical={false} />
              <XAxis dataKey="name" stroke="#77798b" tickLine={false} axisLine={false} />
              <YAxis stroke="#77798b" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: '#1b1c27', border: '1px solid #414253', borderRadius: '10px' }} formatter={value => [`${value}M`, 'Sales']} />
              <Bar dataKey="sales" fill="#c4f05b" radius={[5, 5, 0, 0]} barSize={34} />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="section-intro chart-intro" id="timeline">
          <div>
            <span className="section-kicker">04 / HISTORICAL MOVEMENT</span>
            <h2>The sales timeline</h2>
          </div>
          <p>How global video game sales changed over time.</p>
        </section>

        <section className="panel wide-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">YEARLY GLOBAL SALES</span>
              <h3>Four decades of gaming</h3>
            </div>
            <span className="panel-index">C / 01</span>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={yearData}>
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#292b37" vertical={false} />
              <XAxis dataKey="year" stroke="#77798b" tickLine={false} axisLine={false} />
              <YAxis stroke="#77798b" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: '#1b1c27', border: '1px solid #414253', borderRadius: '10px' }} formatter={value => [`${value}M`, 'Sales']} />
              <Area type="monotone" dataKey="sales" stroke="#a78bfa" strokeWidth={3} fill="url(#salesGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section className="section-intro chart-intro" id="publishers">
          <div>
            <span className="section-kicker">05 / INDUSTRY LEADERS</span>
            <h2>The publisher leaderboard</h2>
          </div>
          <p>The companies with the highest recorded global sales.</p>
        </section>

        <section className="panel publisher-panel">
          {publisherData.map((publisher, index) => (
            <div className="publisher-row" key={publisher.name}>
              <span className="publisher-rank">{String(index + 1).padStart(2, '0')}</span>
              <span className="publisher-name">{publisher.name}</span>
              <div className="publisher-bar">
                <div style={{ width: `${(publisher.sales / (publisherData[0]?.sales || 1)) * 100}%` }}></div>
              </div>
              <strong>{formatSales(publisher.sales)}</strong>
            </div>
          ))}
        </section>

        <section className="section-intro chart-intro" id="games">
          <div>
            <span className="section-kicker">06 / TOP PERFORMERS</span>
            <h2>Games that made history</h2>
          </div>
          <p>The ten highest-selling titles in the dataset.</p>
        </section>

        <section className="panel table-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>RANK</th>
                  <th>GAME TITLE</th>
                  <th>PLATFORM</th>
                  <th>GENRE</th>
                  <th>YEAR</th>
                  <th>GLOBAL SALES</th>
                </tr>
              </thead>
              <tbody>
                {games.map((game, index) => (
                  <tr key={`${game.Name}-${game.Platform}-${index}`}>
                    <td className="rank-cell">{String(index + 1).padStart(2, '0')}</td>
                    <td>{game.Name}</td>
                    <td><span className="platform-tag">{game.Platform}</span></td>
                    <td>{game.Genre}</td>
                    <td>{game.Year_of_Release ?? '—'}</td>
                    <td className="sales-cell">{game.Global_Sales}M</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

<section className="section-intro" id="explore">
  <div>
    <span className="section-kicker">07 / DATA EXPLORER</span>
    <h2>Explore the game universe</h2>
  </div>
  <p>Search and investigate individual game records.</p>
</section>

<section className="panel explore-panel">
  <div className="explore-toolbar">
    <div className="search-box">
      <span>⌕</span>
      <input
        type="text"
        placeholder="Search game titles..."
        value={search}
        onChange={e => {
          setSearch(e.target.value)
          setPage(1)
        }}
      />
    </div>

    <select
      value={selectedGenre}
      onChange={e => {
        setSelectedGenre(e.target.value)
        setPage(1)
      }}
    >
      <option value="">All Genres</option>
      {filterOptions.genres.map(genre => (
        <option key={genre} value={genre}>{genre}</option>
      ))}
    </select>

    <select
      value={selectedPlatform}
      onChange={e => {
        setSelectedPlatform(e.target.value)
        setPage(1)
      }}
    >
      <option value="">All Platforms</option>
      {filterOptions.platforms.map(platform => (
        <option key={platform} value={platform}>{platform}</option>
      ))}
    </select>

    <select
      value={selectedYear}
      onChange={e => {
        setSelectedYear(e.target.value)
        setPage(1)
      }}
    >
      <option value="">All Years</option>
      {filterOptions.years.map(year => (
        <option key={year} value={year}>{year}</option>
      ))}
    </select>

    <button
      className="reset-button"
      onClick={() => {
        setSearch('')
        setSelectedGenre('')
        setSelectedPlatform('')
        setSelectedYear('')
        setPage(1)
      }}
    >
      Reset ↺
    </button>
  </div>

  <div className="explore-info">
    <span>
      Showing <strong>{exploreData.length}</strong> of{' '}
      <strong>{totalGames.toLocaleString()}</strong> games
    </span>
    <span>PAGE {page} / {totalPages}</span>
  </div>

  <div className="table-wrap">
    <table>
      <thead>
  <tr>
    {[
      { label: 'GAME TITLE', key: 'Name' },
      { label: 'PLATFORM', key: 'Platform' },
      { label: 'GENRE', key: 'Genre' },
      { label: 'YEAR', key: 'Year_of_Release' },
      { label: 'PUBLISHER', key: 'Publisher' },
      { label: 'GLOBAL SALES', key: 'Global_Sales' }
    ].map(column => (
      <th
        key={column.key}
        onClick={() => {
          if (sortBy === column.key) {
            setSortOrder(current =>
              current === 'asc' ? 'desc' : 'asc'
            )
          } else {
            setSortBy(column.key)
            setSortOrder('asc')
          }
          setPage(1)
        }}
        style={{ cursor: 'pointer', userSelect: 'none' }}
      >
        {column.label}
        {' '}
        {sortBy === column.key
          ? (sortOrder === 'asc' ? '↑' : '↓')
          : '↕'}
      </th>
    ))}
  </tr>
</thead>
      <tbody>
        {exploreLoading ? (
          <tr><td colSpan="6">Loading games...</td></tr>
        ) : exploreData.length === 0 ? (
          <tr><td colSpan="6">No games found. Try different filters.</td></tr>
        ) : (
          exploreData.map((game, index) => (
            <tr key={`${game.Name}-${game.Platform}-${index}`}>
              <td>{game.Name}</td>
              <td><span className="platform-tag">{game.Platform}</span></td>
              <td>{game.Genre}</td>
              <td>{game.Year_of_Release ?? '—'}</td>
              <td>{game.Publisher}</td>
              <td className="sales-cell">{game.Global_Sales}M</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>

  <div className="pagination">
    <button
      disabled={page <= 1 || exploreLoading}
      onClick={() => setPage(current => current - 1)}
    >
      ← Previous
    </button>

    <span>Page {page} of {totalPages}</span>

    <button
      disabled={page >= totalPages || exploreLoading}
      onClick={() => setPage(current => current + 1)}
    >
      Next →
    </button>
  </div>
</section>

<section className="section-intro" id="predictions">
  <div>
    <span className="section-kicker">08 / PREDICTION LAB</span>
    <h2>Predict a game's potential</h2>
  </div>
  <p>Estimate global sales using our Random Forest model.</p>
</section>

<section className="panel prediction-panel">
  <div className="prediction-heading">
    <div>
      <span className="section-kicker">RANDOM FOREST REGRESSOR</span>
      <h3>Build your game profile</h3>
      <p>Enter the game's attributes to estimate its global sales.</p>
    </div>
    <div className="prediction-icon">✳</div>
  </div>

  <form onSubmit={handlePrediction}>
    <div className="prediction-fields">

      <div className="prediction-field">
        <label>PLATFORM</label>
        <select
          required
          value={predictionInput.Platform}
          onChange={e => setPredictionInput({
            ...predictionInput,
            Platform: e.target.value
          })}
        >
          <option value="">Select platform</option>
          {filterOptions.platforms.map(platform => (
            <option key={platform} value={platform}>{platform}</option>
          ))}
        </select>
      </div>

      <div className="prediction-field">
        <label>RELEASE YEAR</label>
        <input
          type="number"
          min="1980"
          max="2026"
          required
          placeholder="e.g. 2015"
          value={predictionInput.Year_of_Release}
          onChange={e => setPredictionInput({
            ...predictionInput,
            Year_of_Release: e.target.value
          })}
        />
      </div>

      <div className="prediction-field">
        <label>GENRE</label>
        <select
          required
          value={predictionInput.Genre}
          onChange={e => setPredictionInput({
            ...predictionInput,
            Genre: e.target.value
          })}
        >
          <option value="">Select genre</option>
          {filterOptions.genres.map(genre => (
            <option key={genre} value={genre}>{genre}</option>
          ))}
        </select>
      </div>

      <div className="prediction-field">
        <label>PUBLISHER</label>
        <input
          type="text"
          required
          placeholder="e.g. Nintendo"
          value={predictionInput.Publisher}
          onChange={e => setPredictionInput({
            ...predictionInput,
            Publisher: e.target.value
          })}
        />
      </div>

    </div>

    <button
      type="submit"
      className="predict-button"
      disabled={predictionLoading}
    >
      {predictionLoading ? 'ANALYZING...' : 'GENERATE PREDICTION →'}
    </button>
  </form>

  {predictionError && (
    <p className="prediction-error">{predictionError}</p>
  )}

  {prediction !== null && (
    <div className="prediction-result">
      <span className="section-kicker">ESTIMATED GLOBAL SALES</span>
      <h2>{prediction}M</h2>
      <p>Predicted sales in millions of units.</p>
      <small>
        This is a model estimate based on historical data,
        not a guarantee of future performance.
      </small>
    </div>
  )}
</section>

        <section className="section-intro" id="assistant">
          <div>
            <span className="section-kicker">09 / KNOWLEDGE ASSISTANT</span>
            <h2>Ask the gaming industry</h2>
          </div>
          <p>Explore video game sales data and gaming industry insights with grounded AI answers.</p>
        </section>

        <section className="assistant-panel">
          <div className="assistant-panel-heading">
            <div>
              <span className="panel-kicker">GAMESCOPE INTELLIGENCE</span>
              <h3>Your gaming market research companion</h3>
              <p>Ask a question about video games, players, or the industry.</p>
            </div>
            <div className="assistant-heading-actions">
  <button
    type="button"
    className="clear-chat-button"
    onClick={() => {
      setAssistantMessages([])
      setAssistantError('')
      setAssistantQuestion('')
    }}
    disabled={assistantMessages.length === 0}
  >
    CLEAR CHAT
  </button>

  <span className="assistant-status"><i></i> AI ONLINE</span>
</div>
          </div>

          {assistantMessages.length === 0 && (
            <div className="assistant-welcome">
              <span className="assistant-orb">✳</span>
              <h4>What would you like to know?</h4>
              <p>Ask questions about GameScope dataset statistics or explore gaming industry knowledge through referenced documents.</p>
              <div className="assistant-suggestions">
                {[
  "Which platform has the highest global sales?",
  "Who are the top 5 publishers by global sales?",
  "How have video game sales changed over the years?",
  "Which region has the highest video game sales?",
                ].map(question => (
                  <button type="button" key={question} onClick={() => askSuggestedQuestion(question)}>
                    {question}<span>↗</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {assistantMessages.length > 0 && (
            <div className="assistant-messages" aria-live="polite">
              {assistantMessages.map((message, index) => (
                <div
                  className={`assistant-message ${message.role === 'user' ? 'user-message' : 'bot-message'}`}
                  key={`${message.role}-${index}`}
                >
                  <span className="message-label">
                    {message.role === 'user' ? 'YOU' : 'GAMESCOPE AI'}
                  </span>
                  <div className="assistant-markdown">
  <ReactMarkdown>{message.content}</ReactMarkdown>
</div>
                  
{message.sources?.length > 0 && (
  <div className="assistant-sources">
    <span>SOURCES</span>

    {message.sources.map((source, sourceIndex) => (
      <div
        className={`source-chip ${
          source.type === 'dataset' ? 'dataset-source' : 'pdf-source'
        }`}
        key={`${source.document}-${source.page ?? 'dataset'}-${sourceIndex}`}
      >
        {source.type === 'dataset' ? (
          <>
            <span>▤</span>
            <span>
              <strong>{source.document}</strong>
              <small>{source.details}</small>
            </span>
            <span className="source-type">DATASET</span>
          </>
        ) : (
          <>
            <span>▤</span>
            <span>
              <strong>{source.document}</strong>
              <small>
                {source.page !== undefined && source.page !== null
                  ? `Page ${Number(source.page) + 1}`
                  : 'Knowledge base document'}
              </small>
            </span>
            <span className="source-type">PDF</span>
          </>
        )}
      </div>
    ))}
  </div>
)}

                </div>
              ))}
              {assistantLoading && (
                <div className="assistant-message bot-message assistant-thinking">
                  <span className="message-label">GAMESCOPE AI</span>
                  <p>Searching the knowledge base and preparing an answer...</p>
                </div>
              )}
            </div>
          )}

          {assistantError && <p className="assistant-error">{assistantError}</p>}

          <form className="assistant-form" onSubmit={handleAssistantSubmit}>
            <input
              id="assistant-input"
              type="text"
              value={assistantQuestion}
              onChange={e => setAssistantQuestion(e.target.value)}
              placeholder="Ask GameScope anything about the gaming industry..."
              maxLength={1000}
              disabled={assistantLoading}
              aria-label="Ask GameScope AI a question"
            />
            <button type="submit" disabled={assistantLoading || !assistantQuestion.trim()}>
              {assistantLoading ? 'THINKING...' : 'ASK AI ↗'}
            </button>
          </form>
          <p className="assistant-disclaimer">
            Responses are grounded in the GameScope dataset and available knowledge-base documents. Historical dataset statistics and U.S.-specific industry findings are clearly distinguished.
          </p>
        </section>

        <footer className="footer">
          <span>DEVELOPED BY HABIB AHMED · GAMESCOPE</span>
          <span>BUILT WITH REACT · FASTAPI · SCIKIT-LEARN</span>
        </footer>
      </main>
    </div>
  )
}

export default App
