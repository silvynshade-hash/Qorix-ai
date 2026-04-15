'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Question {
  question: string
  options: string[]
  correctAnswer: string
  explanation: string
}

export default function GeneratorPage() {
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState(5)
  const [difficulty, setDifficulty] = useState('medium')
  const [isLoading, setIsLoading] = useState(false)
  const [questions, setQuestions] = useState<Question[]>([])
  const [showAnswers, setShowAnswers] = useState<{ [key: number]: boolean }>({})
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: string }>({})
  const [error, setError] = useState<string | null>(null)

  const generateQuestions = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic')
      return
    }

    setIsLoading(true)
    setError(null)
    setQuestions([])
    setShowAnswers({})
    setSelectedAnswers({})

    try {
      const response = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic,
          count,
          difficulty
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate questions')
      }

      setQuestions(data.questions || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  const toggleAnswer = (index: number) => {
    setShowAnswers(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  return (
    <div className="min-h-screen bg-cyber-bg-main relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,0,0,0.3)_1px,transparent_1px),linear-gradient(90deg,rgba(255,0,0,0.3)_1px,transparent_1px)] bg-[size:50px_50px]"></div>

        {/* Floating Particles */}
        <div className="absolute top-20 left-10 w-2 h-2 rounded-full animate-[float_6s_ease-in-out_infinite]"></div>
        <div className="absolute top-40 right-20 w-3 h-3 rounded-full animate-[float_8s_ease-in-out_infinite]" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-40 left-1/4 w-2 h-2 rounded-full animate-[float_7s_ease-in-out_infinite]" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-20 right-1/3 w-2 h-2 rounded-full animate-[float_5s_ease-in-out_infinite]" style={{ animationDelay: '3s' }}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-cyber-accent-primary/30 bg-cyber-bg-sections/30">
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
            <div className="h-6 w-px bg-cyber-accent-primary/30"></div>
            <h1 className="text-xl font-semibold text-cyber-text-primary">Question Generator</h1>
          </div>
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
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-12">
        {/* Input Section */}
        <div className="bg-cyber-bg-cards/60 border border-cyber-accent-primary/30 rounded-2xl p-8 mb-8 backdrop-blur-sm">
          <h2 className="text-2xl font-bold text-cyber-text-primary mb-6">Generate Practice Questions</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Topic Input */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-cyber-text-secondary mb-2">
                Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Python programming, World History, Biology..."
                className="w-full px-4 py-3 bg-cyber-bg-cards/50 border border-cyber-accent-primary/30 rounded-xl text-cyber-text-primary placeholder-gray-400 focus:outline-none focus:border-cyber-accent-primary/60"
              />
            </div>

            {/* Number of Questions */}
            <div>
              <label className="block text-sm font-medium text-cyber-text-secondary mb-2">
                Number of Questions
              </label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full px-4 py-3 bg-cyber-bg-cards/50 border border-cyber-accent-primary/30 rounded-xl text-cyber-text-primary focus:outline-none focus:border-cyber-accent-primary/60"
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
              </select>
            </div>

            {/* Difficulty */}
            <div>
              <label className="block text-sm font-medium text-cyber-text-secondary mb-2">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-4 py-3 bg-cyber-bg-cards/50 border border-cyber-accent-primary/30 rounded-xl text-cyber-text-primary focus:outline-none focus:border-cyber-accent-primary/60"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-red-300">
              {error}
            </div>
          )}

          {/* Generate Button */}
          <button
            onClick={generateQuestions}
            disabled={isLoading}
            className="mt-6 w-full text-cyber-text-primary font-semibold py-4 px-6 rounded-xl border border-cyber-accent-primary hover:from-cyber-accent-hover hover:to-cyber-accent-active transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 hover-glow"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Generating Questions...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Generate Questions
              </>
            )}
          </button>
        </div>

        {/* Questions Display */}
        {questions.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-cyber-text-primary">Generated Questions</h3>
            
            {questions.map((q, index) => (
              <div
                key={index}
                className="bg-cyber-bg-cards border border-cyber-accent-primary/30 rounded-2xl overflow-hidden"
              >
                {/* Question Header */}
                <div className="p-6 border-b border-cyber-accent-primary/30">
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-cyber-text-primary font-bold">{index + 1}</span>
                    </div>
                    <p className="text-cyber-text-primary text-lg font-medium">{q.question}</p>
                  </div>
                </div>

                {/* Options */}
                <div className="p-6 space-y-3">
                  {q.options.map((option, optIndex) => {
                    const isCorrect = q.correctAnswer === String.fromCharCode(65 + optIndex)
                    const isShown = showAnswers[index]
                    const selectedOption = selectedAnswers[index]
                    const isSelected = selectedOption === String.fromCharCode(65 + optIndex)
                    
                    return (
                      <div
                        key={optIndex}
                        onClick={() => {
                          setSelectedAnswers(prev => ({
                            ...prev,
                            [index]: String.fromCharCode(65 + optIndex)
                          }))
                        }}
                        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                          isShown
                            ? isCorrect
                              ? 'bg-green-500/20 border border-green-500/50'
                              : isSelected
                                ? 'bg-red-500/20 border border-red-500/50'
                                : 'bg-cyber-bg-cards'
                            : isSelected
                              ? ' border border-cyber-accent-primary/60'
                              : 'bg-cyber-bg-cards hover:bg-cyber-bg-cards/50'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm ${
                          isShown && isCorrect
                            ? 'bg-green-500 text-cyber-text-primary'
                            : isShown && isSelected && !isCorrect
                              ? 'bg-red-500 text-cyber-text-primary'
                              : isSelected
                                ? ' text-cyber-text-primary'
                                : 'bg-white/20 text-cyber-text-muted'
                        }`}>
                          {String.fromCharCode(65 + optIndex)}
                        </span>
                        <span className={`${
                          isShown && isCorrect ? 'text-green-400' 
                          : isShown && isSelected && !isCorrect ? 'text-red-400'
                          : isSelected ? 'text-cyber-accent-primary'
                          : 'text-cyber-text-secondary'
                        }`}>
                          {option}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Show Answer / Explanation */}
                <div className="p-6 border-t border-cyber-accent-primary/30 bg-black/20">
                  <button
                    onClick={() => toggleAnswer(index)}
                    className="text-cyber-accent-primary hover:text-cyber-accent-hover text-sm font-medium"
                  >
                    {showAnswers[index] ? 'Hide Answer' : 'Show Answer'}
                  </button>
                  
                  {showAnswers[index] && (
                     <div className="mt-4 p-4 border border-cyber-accent-primary/30 rounded-xl">
                      {selectedAnswers[index] && (
                        <p className={`font-medium mb-2 ${
                          selectedAnswers[index] === q.correctAnswer 
                            ? 'text-green-400' 
                            : 'text-red-400'
                        }`}>
                          {selectedAnswers[index] === q.correctAnswer 
                            ? '✓ Correct!' 
                            : '✗ Incorrect - ' + selectedAnswers[index] + ' is wrong'}
                        </p>
                      )}
                      <p className="text-cyber-accent-primary font-medium mb-2">
                        Correct Answer: {q.correctAnswer}
                      </p>
                      <p className="text-cyber-text-muted text-sm">
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Generate More Button */}
            <button
              onClick={generateQuestions}
              disabled={isLoading}
              className="w-full bg-transparent border border-cyber-accent-primary/30 text-cyber-text-primary font-semibold py-4 px-6 rounded-xl hover:bg-cyber-accent-primary/10 transition-all duration-300 disabled:opacity-50 hover-glow"
            >
              Generate More Questions
            </button>
          </div>
        )}

        {/* Empty State */}
        {questions.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-cyber-text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-cyber-text-primary mb-2">Ready to Generate</h3>
            <p className="text-cyber-text-muted max-w-md mx-auto">
              Enter a topic above and click generate to create practice questions with AI.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}