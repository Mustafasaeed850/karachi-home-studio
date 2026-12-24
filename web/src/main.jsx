import '@fontsource-variable/archivo/wdth.css'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './style.css'

// The name tags in the 3D view are drawn once, so their font has to be there first.
document.fonts.load('600 40px "Archivo Variable"').finally(() => createRoot(document.getElementById('root')).render(<App />))
