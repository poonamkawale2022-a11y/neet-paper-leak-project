import { NavLink, Outlet } from 'react-router-dom';
import { Shield, GraduationCap, Lock, Cpu } from 'lucide-react';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-dark-900/80 backdrop-blur-xl border-b border-dark-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyber-900/50 border border-cyber-800/60
                              text-cyber-400 animate-glow">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold gradient-text tracking-tight">
                  ZeroTrust ExamShield
                </h1>
                <p className="text-[10px] text-dark-400 font-mono uppercase tracking-widest -mt-0.5">
                  Cryptographic Examination System
                </p>
              </div>
            </div>

            {/* Right side */}
            <div className="flex items-center gap-4">
              {/* Live status */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full
                              bg-dark-800/60 border border-dark-700/40">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full
                                   rounded-full bg-cyber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyber-500" />
                </span>
                <Cpu className="w-3 h-3 text-dark-500" />
                <span className="text-xs text-dark-400 font-mono">AES-256 Active</span>
              </div>

              {/* Nav tabs */}
              <nav className="flex items-center gap-1 p-1 bg-dark-800/60 rounded-xl
                              border border-dark-700/40">
                <NavLink
                  to="/faculty"
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                     transition-all duration-200 ${isActive
                      ? 'bg-cyber-700/80 text-white shadow-lg shadow-cyber-900/50'
                      : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700/50'}`
                  }
                >
                  <GraduationCap className="w-4 h-4" />
                  Faculty
                </NavLink>
                <NavLink
                  to="/student"
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                     transition-all duration-200 ${isActive
                      ? 'bg-cyber-700/80 text-white shadow-lg shadow-cyber-900/50'
                      : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700/50'}`
                  }
                >
                  <Lock className="w-4 h-4" />
                  Student
                </NavLink>
              </nav>
            </div>
          </div>
        </div>
      </header>

      {/* ── Page content ───────────────────────────────────────────────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className="border-t border-dark-800/60 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8
                        flex items-center justify-between">
          <p className="text-xs text-dark-500 font-mono">
            ZeroTrust ExamShield v2.0 &nbsp;·&nbsp; Client-Side AES-256
          </p>
          <div className="flex items-center gap-1.5 text-xs text-dark-500">
            <Lock className="w-3 h-3" />
            <span>End-to-End Encrypted</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
