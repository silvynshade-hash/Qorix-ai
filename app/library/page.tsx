'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Conversation {
  id: string
  title: string
  messages: { role: string; content: string }[]
  createdAt: string
}

export default function LibraryPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Load conversations from localStorage
    const saved = localStorage.getItem('quicksolve_chats')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setConversations(parsed)
      } catch (e) {
        console.error('Failed to parse conversations:', e)
      }
    }
    setIsLoading(false)
  }, [])

  const deleteConversation = (id: string) => {
    const updated = conversations.filter(c => c.id !== id)
    setConversations(updated)
    localStorage.setItem('quicksolve_chats', JSON.stringify(updated))
  }

  return (
    <div className="min-h-screen bg-cyber-bg-main">
      {/* Header */}
      <header className="border-b border-cyber-accent-primary/30 bg-cyber-bg-sections/30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-cyber-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <span className="text-cyber-text-primary font-bold text-xl">Qorix</span>
            </Link>
            <div className="h-6 w-px bg-white/20"></div>
            <h1 className="text-xl font-semibold text-cyber-text-primary">Conversation Library</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/chat" className="text-cyber-text-muted hover:text-cyber-text-primary text-sm">
              New Chat
            </Link>
            <Link 
              href="/"
              className="text-cyber-text-muted hover:text-cyber-text-primary transition-colors"
              title="Home"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin h-8 w-8 border-2 border-purple-500 border-t-transparent rounded-full"></div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-cyber-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-cyber-text-primary mb-2">No Conversations Yet</h3>
            <p className="text-cyber-text-muted mb-6">
              Start chatting with AI to save your conversations here.
            </p>
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 px-6 py-3 text-cyber-text-primary rounded-xl hover:opacity-90 transition-opacity"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Start Chatting
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-cyber-text-primary mb-6">
              Your Conversations ({conversations.length})
            </h2>
            
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className="bg-cyber-bg-cards border border-cyber-accent-primary/30 rounded-2xl p-6 hover:border-green-500/50 transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-cyber-text-primary truncate">
                      {conversation.title || 'Untitled Conversation'}
                    </h3>
                    <p className="text-cyber-text-muted text-sm mt-1">
                      {conversation.messages.length} messages • {new Date(conversation.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-gray-500 text-sm mt-2 line-clamp-2">
                      {conversation.messages[conversation.messages.length - 1]?.content.slice(0, 125)}...
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/chat?conversation=${conversation.id}`}
                      className="p-2 bg-purple-600/20 text-cyber-accent-primary rounded-lg hover:bg-purple-600/30 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                    </Link>
                    <button
                      onClick={() => deleteConversation(conversation.id)}
                      className="p-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
