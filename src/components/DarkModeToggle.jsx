import { useTheme } from '../context/ThemeContext'

export default function DarkModeToggle() {
  const { darkMode, toggleDark } = useTheme()
  return (
    <button
      onClick={toggleDark}
      className="w-9 h-9 rounded-xl flex items-center justify-center
        bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600
        text-gray-600 dark:text-gray-300 transition text-lg"
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
      {darkMode ? '☀️' : '🌙'}
    </button>
  )
}