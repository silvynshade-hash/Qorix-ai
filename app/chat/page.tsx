'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  imageUrl?: string
}

interface Chat {
  id: string
  title: string
  messages: Message[]
  lastUpdated: Date
}

export default function ChatPage() {
  const { data: session, status } = useSession()
  const [chats, setChats] = useState<Chat[]>([])
  const [activeChatId, setActiveChatId] = useState<string>('')
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatListRef = useRef<HTMLDivElement>(null)

  // Get storage key - user-specific to ensure private conversations
  // Each user has their own separate chat history stored in localStorage
  const getStorageKey = useCallback(() => {
    if (session?.user?.email) {
      // Use user email as part of the key for unique per-user storage
      const userKey = session.user.email.replace(/[^a-zA-Z0-9]/g, '_')
      return `quicksolve_chats_${userKey}`
    }
    // Fallback for non-logged-in users (guest mode)
    return 'quicksolve_chats_guest'
  }, [session])

  // Load chats from localStorage after session is loaded
  useEffect(() => {
    // Wait for session to finish loading
    if (status === 'loading') return
    
    const storageKey = getStorageKey()
    const savedChats = localStorage.getItem(storageKey)
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats)
        setChats(parsed)
        if (parsed.length > 0) {
          setActiveChatId(parsed[0].id)
        }
      } catch (e) {
        console.error('Failed to parse saved chats:', e)
        initializeNewChat()
      }
    } else {
      initializeNewChat()
    }
    setIsInitialized(true)
  }, [status, getStorageKey])

  // Save chats to localStorage whenever they change
  useEffect(() => {
    if (isInitialized && chats.length > 0 && status !== 'loading') {
      const storageKey = getStorageKey()
      localStorage.setItem(storageKey, JSON.stringify(chats))
    }
  }, [chats, isInitialized, status, getStorageKey])

  const initializeNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: 'New Conversation',
      messages: [],
      lastUpdated: new Date()
    }
    setChats([newChat])
    setActiveChatId(newChat.id)
  }

  const activeChat = chats.find(c => c.id === activeChatId)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' })
  }

  const scrollToTop = () => {
    const messagesContainer = document.querySelector('.messages-container')
    if (messagesContainer) {
      messagesContainer.scrollTop = 0
    }
  }

  useEffect(() => {
    // Scroll sidebar to show active chat when switching
    const chatList = document.getElementById('chat-list')
    const activeElement = document.querySelector('.chat-item-active')
    if (activeElement && chatList) {
      activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [activeChatId])

  useEffect(() => {
    // When switching to a new chat (no messages), scroll to show welcome message
    if (activeChat && activeChat.messages.length === 0) {
      scrollToTop()
    } else {
      scrollToBottom()
    }
  }, [activeChat?.messages, activeChatId])

  // Scroll to bottom when switching chats or when new chat is created
  useEffect(() => {
    if (activeChatId) {
      setTimeout(() => {
        if (activeChat && activeChat.messages.length === 0) {
          scrollToTop()
        } else {
          scrollToBottom()
        }
      }, 100)
    }
  }, [activeChatId])

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading || !activeChat) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
      imageUrl: uploadedImage || undefined
    }

    setInput('')
    setUploadedImage(null)
    setIsLoading(true)
    setError(null)

    // Add user message
    setChats(prev => prev.map(chat => 
      chat.id === activeChatId 
        ? { ...chat, messages: [...chat.messages, userMessage], lastUpdated: new Date() }
        : chat
    ))

    try {
      // Get conversation history
      const history = activeChat.messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))

      // Call AI API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage.content,
          history,
          image: userMessage.imageUrl
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get AI response')
      }

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date()
      }

      // Update chat with AI response
      setChats(prev => prev.map(chat => 
        chat.id === activeChatId 
          ? { ...chat, messages: [...chat.messages, aiResponse], lastUpdated: new Date() }
          : chat
      ))

      // Update chat title if it's the first message
      if (activeChat.messages.length === 0 && userMessage.content.length > 30) {
        setChats(prev => prev.map(chat =>
          chat.id === activeChatId
            ? { ...chat, title: userMessage.content.slice(0, 30) + '...' }
            : chat
        ))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      
      // Add error message
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${err instanceof Error ? err.message : 'Something went wrong'}. Please check your OpenAI API key configuration.`,
        timestamp: new Date()
      }

      setChats(prev => prev.map(chat => 
        chat.id === activeChatId 
          ? { ...chat, messages: [...chat.messages, errorMessage] }
          : chat
      ))
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const createNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: 'New Conversation',
      messages: [],
      lastUpdated: new Date()
    }
    setChats(prev => [newChat, ...prev])
    setActiveChatId(newChat.id)
    setError(null)
  }

  const deleteChat = (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const newChats = chats.filter(c => c.id !== chatId)
    setChats(newChats)
    if (activeChatId === chatId) {
      if (newChats.length > 0) {
        setActiveChatId(newChats[0].id)
      } else {
        createNewChat()
      }
    }
  }

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-cyber-bg-main flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-cyber-accent-primary border-t-transparent rounded-full"></div>
      </div>
    )
  }

  return (
    <div className="h-screen bg-cyber-bg-main relative overflow-hidden flex">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-cyber-accent-primary/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-cyber-accent-primary/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,0,0,0.2)_1px,transparent_1px),linear-gradient(90deg,rgba(255,0,0,0.2)_1px,transparent_1px)] bg-[size:40px_40px]"></div>

        {/* Floating Particles */}
        <div className="absolute top-20 left-10 w-2 h-2 bg-cyber-accent-primary/50 rounded-full animate-[float_6s_ease-in-out_infinite]"></div>
        <div className="absolute top-40 right-20 w-3 h-3 bg-cyber-accent-primary/50 rounded-full animate-[float_8s_ease-in-out_infinite]" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-40 left-1/4 w-2 h-2 bg-cyber-accent-primary/50 rounded-full animate-[float_7s_ease-in-out_infinite]" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-20 right-1/3 w-2 h-2 bg-cyber-accent-primary/50 rounded-full animate-[float_5s_ease-in-out_infinite]" style={{ animationDelay: '3s' }}></div>
      </div>
      {/* Sidebar */}
      <aside className="relative z-10 w-72 bg-slate-800/50 border-r border-cyber-accent-primary/30 flex flex-col">
        {/* New Chat Button */}
        <div className="p-4">
          <button
            onClick={createNewChat}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-cyber-accent-primary to-cyber-accent-active text-cyber-text-primary font-semibold rounded-xl border border-cyber-accent-primary hover:from-cyber-accent-hover hover:to-cyber-accent-active transition-all duration-300 hover-glow"
          >
            <svg className="w-5 h-5 text-cyber-accent-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Chat
          </button>
        </div>

        {/* Chat List */}
        <div id="chat-list" className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="space-y-2">
            {chats.map(chat => (
              <div
                key={chat.id}
                className={`group relative w-full text-left p-3 rounded-lg transition-all duration-200 cursor-pointer chat-item-active ${
                  activeChatId === chat.id
                    ? 'bg-cyber-bg-cards/30 border-2 border-cyber-accent-primary shadow-[0_0_10px_rgba(255,0,255,0.3)]'
                    : 'bg-cyber-bg-cards/20 hover:bg-cyber-bg-cards/40 border border-cyber-accent-primary/20 hover:border-cyber-accent-primary/40'
                }`}
                onClick={() => setActiveChatId(chat.id)}
              >
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5 text-cyber-text-muted flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <p className="text-cyber-text-primary font-medium truncate">{chat.title}</p>
                    <p className="text-gray-500 text-xs">
                      {chat.messages.length > 0 
                        ? `${chat.messages.length} messages` 
                        : 'No messages yet'}
                    </p>
                  </div>
                  <button
                    onClick={(e) => deleteChat(chat.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-cyber-text-muted hover:text-red-400 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User Info */}
        <div className="p-4 border-t border-cyber-accent-primary/30">
          {session?.user ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-cyber-accent-primary to-cyber-accent-active rounded-full flex items-center justify-center">
                <span className="text-cyber-text-primary font-medium">
                  {session.user.email?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-cyber-text-primary font-medium truncate text-sm">
                  {session.user.email}
                </p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="p-2 text-cyber-text-muted hover:text-red-400 transition-colors"
                title="Sign out"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-3 p-2 rounded-lg border border-cyber-accent-primary/30 hover:bg-cyber-bg-cards hover:border-cyber-accent-primary/60 transition-all"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-cyber-accent-primary to-cyber-accent-active rounded-full border-2 border-cyber-accent-primary flex items-center justify-center">
                <span className="text-cyber-text-primary font-medium">U</span>
              </div>
              <div className="flex-1">
                <p className="text-cyber-text-primary font-medium">Sign In</p>
              </div>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="relative z-10 flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 px-6 flex items-center justify-between border-b border-cyber-accent-primary/30 bg-cyber-bg-sections/30">
          <h1 className="text-xl font-semibold text-cyber-text-primary">
            {activeChat?.title || 'New Conversation'}
          </h1>
          <div className="flex items-center gap-4">
            {error && (
              <span className="text-red-400 text-sm">{error}</span>
            )}
            <Link href="/" className="p-2 text-cyber-text-muted hover:text-cyber-text-primary transition-colors" title="Home">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </Link>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 messages-container">
          {!activeChat || activeChat.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-cyber-accent-primary to-cyber-accent-active rounded-2xl border-4 border-cyber-accent-primary flex items-center justify-center mb-6">
                <svg className="w-10 h-10 text-cyber-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-cyber-text-primary mb-2">Welcome to Qorix</h2>
              <p className="text-cyber-text-muted max-w-md">
                Start a conversation with AI. Ask questions, get explanations, or generate practice problems.
              </p>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto">
              <div className="space-y-6">
                {activeChat.messages.map(message => (
                  <div
                    key={message.id}
                    className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center border-2 border-cyber-accent-primary ${
                      message.role === 'user'
                        ? 'bg-gradient-to-br from-cyber-accent-primary to-cyber-accent-active'
                        : 'bg-gradient-to-br from-cyber-accent-primary to-cyber-accent-active'
                    }`}>
                      {message.role === 'user' ? (
                        <span className="text-cyber-text-primary text-sm font-medium">U</span>
                      ) : (
                        <svg className="w-4 h-4 text-cyber-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )}
                    </div>

                    {/* Message Content */}
                    <div className={`flex-1 ${message.role === 'user' ? 'text-right' : ''}`}>
                      <div className={`inline-block p-4 rounded-2xl ${
                        message.role === 'user'
                          ? 'bg-transparent text-cyber-text-primary border-2 border-cyber-accent-primary'
                          : message.content.startsWith('Error:')
                            ? 'bg-transparent text-red-300 border-2 border-red-500/50'
                            : 'bg-transparent text-cyber-text-primary border-2 border-cyber-accent-primary'
                      }`}>
                        {message.imageUrl && (
                          <img
                            src={message.imageUrl}
                            alt="Uploaded"
                            className="max-w-full h-auto rounded-lg mb-2"
                          />
                        )}
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                      <p className="text-gray-500 text-xs mt-2">
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex gap-4 mt-6">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyber-accent-primary to-cyber-accent-active border-2 border-cyber-accent-primary flex items-center justify-center">
                    <svg className="w-4 h-4 text-cyber-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div className="inline-block bg-transparent border-2 border-cyber-accent-primary rounded-2xl p-4">
                    <div className="flex items-center gap-1">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                      <span className="text-cyber-text-primary text-sm font-medium">Responding...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-6 border-t border-cyber-accent-primary/30 bg-cyber-bg-sections/20 backdrop-blur-sm">
          <div className="max-w-3xl mx-auto">
            <div className="relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder={uploadedImage ? "Describe or ask about the image..." : "Type your message..."}
                rows={1}
                className="w-full bg-transparent border-2 border-cyber-accent-primary/50 rounded-2xl px-6 py-4 pr-14 text-cyber-text-primary placeholder-cyber-text-muted focus:outline-none focus:border-cyber-accent-primary focus:shadow-[0_0_20px_rgba(255,0,255,0.3)] resize-none"
                style={{ minHeight: '56px', maxHeight: '200px' }}
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                <label className="p-2 bg-cyber-bg-cards/50 rounded-xl text-cyber-text-muted hover:text-cyber-text-primary hover:bg-white/20 transition-all cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const reader = new FileReader()
                        reader.onloadend = () => {
                          setUploadedImage(reader.result as string)
                        }
                        reader.readAsDataURL(file)
                      }
                    }}
                    className="hidden"
                  />
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </label>
                <button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || isLoading}
                  className="p-2 bg-gradient-to-r from-cyber-accent-primary to-cyber-accent-active rounded-xl text-cyber-text-primary disabled:opacity-50 disabled:cursor-not-allowed hover:from-purple-500 hover:to-blue-500 transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
            <p className="text-gray-500 text-xs mt-2 text-center">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
