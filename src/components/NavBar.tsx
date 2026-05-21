import { Menu, X } from 'lucide-react'
import React from 'react'
import vaulixIconText from '../assets/vaulix-icon-text.svg'

export default function NavBar({ onLaunch }: { onLaunch: () => void }) {
  const [isOpen, setIsOpen] = React.useState(false)

  return (
    <nav className="backdrop-blur-sm sticky top-0 z-40 bg-vaulix-main-bg/90 border-b border-vaulix-surface-bg/20 shadow-sm">
      <div className="mx-auto max-w-7xl px-5 py-4 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={vaulixIconText} alt="Vaulix" className="h-8 w-auto" />
            <div className="hidden text-xs text-vaulix-secondary-text md:block">Security that stays with you</div>
          </div>

          <div className="hidden items-center gap-3 text-sm text-vaulix-secondary-text lg:flex">
            <a href="#preview" className="hover:text-vaulix-main-text">Preview</a>
            <a href="#features" className="hover:text-vaulix-main-text">Features</a>
            <a href="#how-it-works" className="hover:text-vaulix-main-text">How it works</a>
            <a href="#security" className="hover:text-vaulix-main-text">Security</a>
            <a href="#about" className="hover:text-vaulix-main-text">About</a>
            <a href="#contact" className="hover:text-vaulix-main-text">Contact</a>
            <button onClick={onLaunch} className="btn-primary ml-1">Launch Vaulix</button>
          </div>

          <button
            onClick={() => setIsOpen((prev) => !prev)}
            className="rounded-xl border border-vaulix-surface-bg p-2 text-vaulix-secondary-text lg:hidden"
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        <div className={`${isOpen ? 'mt-4 flex' : 'hidden'} flex-col gap-2 rounded-2xl border border-vaulix-surface-bg bg-vaulix-dark-card/80 p-3 text-sm text-vaulix-secondary-text lg:hidden`}>
          <a href="#preview" className="hover:text-vaulix-main-text">Preview</a>
          <a href="#features" className="hover:text-vaulix-main-text">Features</a>
          <a href="#how-it-works" className="hover:text-vaulix-main-text">How it works</a>
          <a href="#security" className="hover:text-vaulix-main-text">Security</a>
          <a href="#about" className="hover:text-vaulix-main-text">About</a>
          <a href="#contact" className="hover:text-vaulix-main-text">Contact</a>
          <button onClick={onLaunch} className="btn-primary mt-2 w-full">Launch Vaulix</button>
        </div>
      </div>
    </nav>
  )
}
