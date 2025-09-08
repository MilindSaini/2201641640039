import React, { useState, useEffect } from 'react'
import './App.css'
import {
  Container, Typography, TextField, Button, Grid, List, ListItem, ListItemText, Box
} from '@mui/material'
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useParams,
  useNavigate
} from 'react-router-dom'

const DEFAULT_VALIDITY = 30 
const STORAGE_KEY = 'shortenedUrls'
const getStoredUrls = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []
  } catch {
    return []
  }
}
const setStoredUrls = (urls) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(urls))
}

function RedirectShortUrl({ shortenedUrls }) {
  const { shortcode } = useParams()
  const navigate = useNavigate()
  useEffect(() => {
    const found = shortenedUrls.find(
      item => item.shortcode === shortcode
    )
    if (found) {
      window.location.href = found.originalUrl
    } else {
      setTimeout(() => navigate('/'), 2000)
    }
  }, [shortcode, shortenedUrls, navigate])
  return (
    <Container>
      <Typography variant="h6" sx={{ mt: 4 }}>
        {shortenedUrls.some(item => item.shortcode === shortcode)
          ? 'Redirecting...'
          : 'Short URL not found. Redirecting to home.'}
      </Typography>
    </Container>
  )
}

function MainApp() {
  const [inputs, setInputs] = useState([
    { url: '', validity: '', shortcode: '' },
    { url: '', validity: '', shortcode: '' },
    { url: '', validity: '', shortcode: '' },
    { url: '', validity: '', shortcode: '' },
    { url: '', validity: '', shortcode: '' },
  ])
  const [shortenedUrls, setShortenedUrls] = useState(getStoredUrls())
  const [errors, setErrors] = useState({})

  // Helper to check uniqueness of shortcodes, ignoring the current input index
  const isShortcodeUnique = (code, currentIdx = -1) =>
    !shortenedUrls.some(item => item.shortcode === code) &&
    !inputs.some((input, idx) => idx !== currentIdx && input.shortcode === code)

  const handleInputChange = (index, field, value) => {
    const newInputs = [...inputs]
    newInputs[index][field] = value
    setInputs(newInputs)
  }

  const isValidUrl = (url) => {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  const isValidShortcode = (code) =>
    /^[a-zA-Z0-9]{3,10}$/.test(code)

  const validateInputs = () => {
    const newErrors = {}
    inputs.forEach((input, idx) => {
      if (input.url) {
        if (!isValidUrl(input.url)) {
          newErrors[`url${idx}`] = 'Invalid URL'
        }
        if (input.validity && (!/^\d+$/.test(input.validity) || parseInt(input.validity) <= 0)) {
          newErrors[`validity${idx}`] = 'Validity must be a positive integer'
        }
        if (input.shortcode) {
          if (!isValidShortcode(input.shortcode)) {
            newErrors[`shortcode${idx}`] = 'Shortcode must be 3-10 alphanumeric chars'
          } else if (!isShortcodeUnique(input.shortcode, idx)) {
            newErrors[`shortcode${idx}`] = 'Shortcode must be unique'
          }
        }
      }
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const generateShortCode = () => {
    let code
    do {
      code = Math.random().toString(36).substring(2, 8)
    } while (!isShortcodeUnique(code))
    return code
  }

  const handleShorten = () => {
    if (!validateInputs()) {
      logger.error('Validation failed')
      return
    }

    const now = new Date()
    const newShortened = inputs
      .filter(input => input.url)
      .map(input => {
        const shortcode = input.shortcode ? input.shortcode : generateShortCode()
        const validity = input.validity ? parseInt(input.validity) : DEFAULT_VALIDITY
        const expiry = new Date(now.getTime() + validity * 60000)
        return {
          originalUrl: input.url,
          shortcode,
          shortUrl: `http://localhost:3000/${shortcode}`,
          createdAt: now.toLocaleString(),
          expiresAt: expiry.toLocaleString(),
        }
      })
    const updatedUrls = [...shortenedUrls, ...newShortened]
    setShortenedUrls(updatedUrls)
    setStoredUrls(updatedUrls)
    logger.log(`Shortened URLs: ${newShortened.map(u => u.shortUrl).join(', ')}`)
    setInputs(inputs.map(() => ({ url: '', validity: '', shortcode: '' })))
    setErrors({})
  }

  return (
    <Container maxWidth="md">
      <Typography variant="h4" component="h1" gutterBottom>
        URL Shortener
      </Typography>
      <Box component="form" noValidate autoComplete="off" sx={{ mb: 2 }}>
        <Grid container spacing={2}>
          {inputs.map((input, idx) => (
            <React.Fragment key={idx}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label={`URL ${idx + 1}`}
                  value={input.url}
                  onChange={e => handleInputChange(idx, 'url', e.target.value)}
                  error={!!errors[`url${idx}`]}
                  helperText={errors[`url${idx}`]}
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField
                  fullWidth
                  label="Validity (min)"
                  value={input.validity}
                  onChange={e => handleInputChange(idx, 'validity', e.target.value)}
                  error={!!errors[`validity${idx}`]}
                  helperText={errors[`validity${idx}`] || 'Default: 30'}
                />
              </Grid>
              <Grid item xs={6} md={4}>
                <TextField
                  fullWidth
                  label="Custom Shortcode"
                  value={input.shortcode}
                  onChange={e => handleInputChange(idx, 'shortcode', e.target.value)}
                  error={!!errors[`shortcode${idx}`]}
                  helperText={errors[`shortcode${idx}`] || 'Optional'}
                />
              </Grid>
            </React.Fragment>
          ))}
        </Grid>
        <Button
          variant="contained"
          color="primary"
          onClick={handleShorten}
          sx={{ mt: 3 }}
        >
          Shorten URLs
        </Button>
      </Box>

      {shortenedUrls.length > 0 && (
        <>
          <Typography variant="h6" component="h3" mt={4} gutterBottom>
            Shortened URLs
          </Typography>
          <List>
            {shortenedUrls.map((item, idx) => (
              <ListItem key={idx} divider>
                <ListItemText
                  primary={
                    <span>
                      <strong>
                        <a href={`/${item.shortcode}`}>{item.shortUrl}</a>
                      </strong> (expires: {item.expiresAt})
                    </span>
                  }
                  secondary={
                    <>
                      <div>Original: {item.originalUrl}</div>
                      <div>Created: {item.createdAt}</div>
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        </>
      )}
    </Container>
  )
}

export default function App() {
  const [shortenedUrls, setShortenedUrls] = useState(getStoredUrls())
  useEffect(() => {
    const onStorage = () => setShortenedUrls(getStoredUrls())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <Router>
      <Routes>
        <Route path="/" element={<MainApp />} />
        <Route path="/:shortcode" element={<RedirectShortUrl shortenedUrls={shortenedUrls} />} />
      </Routes>
    </Router>
  )
}

