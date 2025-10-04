"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import MaxWidthWrapper from "./MaxWidthWrapper";
import Link from "next/link";
import {
  LoginLink,
  RegisterLink,
  LogoutLink,
} from "@kinde-oss/kinde-auth-nextjs/components";
import {
  User,
  Moon,
  Sun,
  LogOut,
  Search,
  ChevronDown,
  LayoutDashboard,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { motion, AnimatePresence, useAnimation } from "framer-motion";

export default function Navbar() {
  const { user } = useKindeBrowserClient();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isThemeMounted, setIsThemeMounted] = useState(false);
  const [isUserDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const controls = useAnimation();
  const scrollThreshold = 10;

  // Theme initialization and scroll effects
  useEffect(() => {
    const storedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    setDarkMode(storedTheme ? storedTheme === "dark" : systemPrefersDark);
    setIsThemeMounted(true);
  }, []);

  // Theme persistence
  useEffect(() => {
    if (!isThemeMounted) return;
    
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
    
    // Update navbar colors immediately after theme change
    controls.start({
      backgroundColor: darkMode 
        ? scrolled ? "rgba(17, 24, 39, 0.98)" : "rgba(31, 41, 55, 1)"
        : scrolled ? "rgba(255, 255, 255, 0.98)" : "rgba(255, 255, 255, 1)",
      transition: { duration: 0.3 }
    });
  }, [darkMode, isThemeMounted, scrolled, controls]);

  // Scroll handler with throttling
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;
    
    const updateScrolled = () => {
      const isScrolled = lastScrollY > scrollThreshold;
      setScrolled(isScrolled);
      
      controls.start({
        backgroundColor: darkMode 
          ? isScrolled ? "rgba(17, 24, 39, 0.98)" : "rgba(31, 41, 55, 1)"
          : isScrolled ? "rgba(255, 255, 255, 0.98)" : "rgba(255, 255, 255, 1)",
        boxShadow: isScrolled 
          ? "0 4px 20px rgba(0, 0, 0, 0.08)" 
          : "0 0px 0px rgba(0, 0, 0, 0)",
        transition: { duration: 0.3 }
      });
      
      ticking = false;
    };

    const handleScroll = () => {
      lastScrollY = window.scrollY;
      if (!ticking) {
        window.requestAnimationFrame(updateScrolled);
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [darkMode, controls]);

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userDropdownRef.current &&
        !userDropdownRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
      if (
        isOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node) &&
        !(event.target as Element).closest('button[aria-label="Toggle menu"]')
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Body overflow handling
  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", isOpen);
    return () => {
      document.body.classList.remove("overflow-hidden");
    };
  }, [isOpen]);

  // Escape key handler for dropdowns
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isUserDropdownOpen) setUserDropdownOpen(false);
        if (isOpen) setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isUserDropdownOpen, isOpen]);

  // Helper functions
  const getUserName = useCallback(() => {
    if (!user) return "";
    return user.given_name || user.email?.split("@")[0] || "User";
  }, [user]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Actual search implementation would go here
    console.log("Searching for:", searchQuery);
    setIsOpen(false);
  };

  // Memoized theme toggle component
  const ThemeToggleButtons = useMemo(() => {
    return ({ className = "" }: { className?: string }) => (
      <div className={`flex items-center gap-1 ${className}`}>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`p-2 rounded-full transition-all ${
            !darkMode
              ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg"
              : "text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700/50"
          }`}
          onClick={() => setDarkMode(false)}
          aria-pressed={!darkMode}
          aria-label="Light mode"
        >
          <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`p-2 rounded-full transition-all ${
            darkMode
              ? "bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-lg"
              : "text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700/50"
          }`}
          onClick={() => setDarkMode(true)}
          aria-pressed={darkMode}
          aria-label="Dark mode"
        >
          <Moon className="h-4 w-4 sm:h-5 sm:w-5" />
        </motion.button>
      </div>
    );
  }, [darkMode]);

  return (
    <>
      <motion.nav
        className="sticky top-0 z-50 transition-all duration-300"
        animate={controls}
        initial={{
          backgroundColor: darkMode ? "rgba(31, 41, 55, 1)" : "rgba(255, 255, 255, 1)",
        }}
      >
        <MaxWidthWrapper className="px-4 sm:px-6">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <motion.div 
              className="flex items-center"
              whileHover={{ scale: 1.02 }}
            >
              <Link
                href="/"
                className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center"
                aria-label="Home"
              >
                  IN <span className="text-blue-500">VOICE</span>
              </Link>
            </motion.div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-4">
              {/* Search */}
              <motion.form
                onSubmit={handleSearch}
                className="relative"
                whileHover={{ scale: 1.02 }}
              >
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                  <Search className="h-4 w-4 text-gray-400" />
                </div>
                <motion.input
                  type="text"
                  placeholder="Search invoices..."
                  className="w-48 lg:w-64 pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-800 dark:text-gray-200 placeholder:text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  whileFocus={{ 
                    boxShadow: "0 0 0 3px rgba(59, 130, 246, 0.3)"
                  }}
                  aria-label="Search invoices"
                />
              </motion.form>

              {/* User Area */}
              {user ? (
                <div className="relative" ref={userDropdownRef}>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setUserDropdownOpen((prev) => !prev)}
                    className="flex items-center space-x-2 px-3 py-2 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl hover:shadow-md transition-all"
                    aria-expanded={isUserDropdownOpen}
                    aria-controls="user-dropdown-menu"
                    aria-label="User menu"
                  >
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 h-8 w-8 rounded-full flex items-center justify-center shadow-inner">
                      {user.picture ? (
                        <motion.img
                          src={user.picture}
                          alt="Profile"
                          className="h-7 w-7 rounded-full object-cover border border-white dark:border-gray-800"
                          whileHover={{ scale: 1.1 }}
                        />
                      ) : (
                        <User className="h-4 w-4 text-white" />
                      )}
                    </div>
                    <span className="hidden lg:inline text-sm font-medium text-gray-800 dark:text-gray-200">
                      {getUserName()}
                    </span>
                    <motion.div
                      animate={{ rotate: isUserDropdownOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    </motion.div>
                  </motion.button>

                  <AnimatePresence>
                    {isUserDropdownOpen && (
                      <motion.div
                        id="user-dropdown-menu"
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl z-50 overflow-hidden backdrop-blur-lg"
                        role="menu"
                      >
                        <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900">
                          <p className="font-bold text-gray-900 dark:text-white truncate">
                            {getUserName()}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {user.email}
                          </p>
                        </div>

                        <div className="p-2">
                          <motion.div
                            whileHover={{ x: 5 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <Link
                              href="/dashboard"
                              className="flex items-center gap-3 px-4 py-3 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
                              onClick={() => setUserDropdownOpen(false)}
                              role="menuitem"
                            >
                              <LayoutDashboard className="h-5 w-5 text-blue-500" />
                              <span className="font-medium">Dashboard</span>
                            </Link>
                          </motion.div>
                        </div>

                        <div className="p-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50 dark:bg-gray-800/50">
                          <ThemeToggleButtons />
                          <motion.div
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <LogoutLink 
                              className="flex items-center gap-1 text-sm px-3 py-1.5 bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-800/30 text-red-600 dark:text-red-400 rounded-xl hover:shadow-sm transition-all"
                              role="menuitem"
                            >
                              <LogOut className="h-4 w-4" />
                              <span className="hidden sm:inline">Sign Out</span>
                            </LogoutLink>
                          </motion.div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <motion.div
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <LoginLink className="text-sm px-4 py-2.5 rounded-2xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all hover:shadow-sm font-medium">
                      Sign in
                    </LoginLink>
                  </motion.div>
                  <motion.div
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <RegisterLink className="text-sm px-4 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-md transition-all font-medium flex items-center">
                      Get started <ArrowRight className="ml-1.5 h-4 w-4 inline" />
                    </RegisterLink>
                  </motion.div>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <div className="md:hidden flex items-center gap-3">
              <ThemeToggleButtons className="hidden xs:flex" />
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle menu"
                aria-expanded={isOpen}
                aria-controls="mobile-menu"
                className="p-2 rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 hover:shadow-md transition-all"
              >
                {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </motion.button>
            </div>
          </div>
        </MaxWidthWrapper>
      </motion.nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              ref={mobileMenuRef}
              id="mobile-menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ 
                duration: 0.4, 
                ease: [0.25, 1, 0.5, 1] 
              }}
              className="fixed inset-y-0 right-0 z-40 w-full max-w-sm bg-white dark:bg-gray-900 md:hidden p-5 space-y-6 overflow-y-auto"
            >
              <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-800">
                <Link
                  href="/"
                  className="text-xl font-bold text-gray-900 dark:text-white flex items-center"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-2 py-1 rounded-xl mr-1 shadow-md">
                    INVOICE
                  </span>
                </Link>
                <div className="flex items-center gap-3">
                  <ThemeToggleButtons />
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-2 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
                    aria-label="Close menu"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>

              {/* Mobile Search */}
              <form onSubmit={handleSearch} className="relative">
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                  <Search className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search invoices..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 placeholder:text-sm shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search invoices"
                />
              </form>

              {/* Mobile User Area */}
              {user ? (
                <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl">
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 h-12 w-12 rounded-full flex items-center justify-center shadow-inner">
                      {user.picture ? (
                        <img
                          src={user.picture}
                          alt="Profile"
                          className="h-10 w-10 rounded-full object-cover border border-white dark:border-gray-800"
                        />
                      ) : (
                        <User className="h-5 w-5 text-white" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white truncate max-w-[150px]">
                        {getUserName()}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[150px]">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <motion.div
                      whileHover={{ x: 5 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <Link
                        href="/dashboard"
                        className="flex items-center gap-3 px-4 py-3 text-sm rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
                        onClick={() => setIsOpen(false)}
                      >
                        <LayoutDashboard className="h-5 w-5 text-blue-500" />
                        <span className="font-medium">Dashboard</span>
                      </Link>
                    </motion.div>
                  </div>
                                    <ThemeToggleButtons />


                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <LogoutLink
                      className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-800/30 text-red-600 dark:text-red-400 rounded-2xl mt-4 font-medium"
                      onClick={() => setIsOpen(false)}
                    >
                      <LogOut className="h-5 w-5" />
                      Sign Out
                    </LogoutLink>
                  </motion.div>
                </div>
              ) : (
                <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <LoginLink
                      className="block w-full text-center py-3.5 border border-gray-300 dark:border-gray-600 rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-medium"
                      onClick={() => setIsOpen(false)}
                    >
                      Sign in
                    </LoginLink>
                  </motion.div>
                  <motion.div
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <RegisterLink
                      className="block w-full text-center py-3.5 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl shadow-md hover:from-blue-700 hover:to-indigo-800 transition-all font-medium"
                      onClick={() => setIsOpen(false)}
                    >
                      Get Started
                    </RegisterLink>
                  </motion.div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
} 