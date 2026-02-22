import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/glass.css'
import './styles/monkey.css'

// No StrictMode — it causes double effect execution which duplicates gesture captures
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
