"use client";
import { useEffect, useState } from "react";

const ThemeToggle = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    
    setDarkMode(
      storedTheme ? storedTheme === "dark" : systemPrefersDark
    );
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode, isMounted]);

  if (!isMounted) {
    return null;
  }

  return (
    <div className="flex items-center space-x-4">
      <button
        className={`px-3 py-1 rounded-md transition-colors duration-300 ${
          !darkMode
            ? "bg-amber-500 text-white font-medium"
            : "text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700"
        }`}
        onClick={() => setDarkMode(false)}
        aria-pressed={!darkMode}
      >
        Light Mode
      </button>
      
      <button
        className={`px-3 py-1 rounded-md transition-colors duration-300 ${
          darkMode
            ? "bg-amber-500 text-white font-medium"
            : "text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700"
        }`}
        onClick={() => setDarkMode(true)}
        aria-pressed={darkMode}
      >
        Dark Mode
      </button>
    </div>
  );
};

export default ThemeToggle;