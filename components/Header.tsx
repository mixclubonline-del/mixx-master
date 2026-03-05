
import React from 'react';
import { PlayIcon, PauseIcon, RewindIcon, FastForwardIcon, RecordIcon, HamburgerMenuIcon, SkipBackIcon, SkipForwardIcon } from './shared/Icons';

const NavItem: React.FC<{ children: React.ReactNode; active?: boolean }> = ({ children, active }) => (
  <button className={`px-3 py-2 text-sm transition-colors duration-200 ${active ? 'text-white bg-white/10 rounded-md' : 'text-gray-400 hover:text-white'}`}>
    {children}
  </button>
);

const Header: React.FC = () => {
  const navItems = ['Dashboard', 'AI Store', 'Mixing Studio', 'Blog', 'Mastering Studio', 'Distribution', 'March Store', 'Coming Soon'];

  return (
    <header className="bg-[#12112A]/50 border border-white/10 rounded-lg p-3 backdrop-blur-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button className="text-gray-400 hover:text-white">
            <HamburgerMenuIcon />
          </button>
          <div className="flex items-center gap-2 text-gray-400">
            <button className="hover:text-white"><SkipBackIcon /></button>
            <button className="hover:text-white"><RewindIcon /></button>
            <button className="hover:text-white"><PlayIcon /></button>
            <button className="hover:text-white"><FastForwardIcon /></button>
            <button className="hover:text-white"><SkipForwardIcon /></button>
            <button className="text-red-500"><RecordIcon /></button>
          </div>
        </div>
        <div className="hidden lg:flex items-center text-gray-400">
          <span className="text-sm">120.0 bpm</span>
          <span className="mx-4 w-px h-4 bg-gray-600"></span>
          <span className="text-sm">4 / 4</span>
        </div>
      </div>
      <div className="mt-3 border-t border-white/10 pt-3">
        <nav className="flex items-center gap-2 overflow-x-auto pb-2 -mb-2">
          {navItems.map((item, index) => (
            <NavItem key={item} active={index === 0}>
              {item}
            </NavItem>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Header;
