import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { message, history, image } = await request.json()

    // Check for OpenAI API key
    const apiKey = process.env.OPENAI_API_KEY
    
    if (image) {
      // Try OpenAI Vision
      if (apiKey && !apiKey.includes('your_')) {
        try {
          const visionMessages = [
            {
              role: 'system',
              content: `You are a math and problem-solving AI assistant for Qorix. When given an image of a worksheet, test, or problem, extract and list the EXACT questions or problems shown. Do NOT describe the image generally - list the specific problems the student needs to solve. For math problems, show the exact numbers and operations. If there are multiple choice questions, list each option. Be concise and direct. Your response must be 30-50 words maximum.`
            },
            {
              role: 'user',
              content: [
                { type: 'text', text: message || 'What problems are shown in this image?' },
                {
                  type: 'image_url',
                  image_url: { url: image }
                }
              ]
            }
          ]

          const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4o',
              messages: visionMessages,
              max_tokens: 100
            })
          })

          if (response.ok) {
            const data = await response.json()
            const aiMessage = data.choices[0]?.message?.content || 'Sorry, I could not analyze the image.'
            return NextResponse.json({ message: aiMessage })
          }
        } catch (visionError) {
          console.log('Vision API error:', visionError)
        }
      }

      // If vision fails
      return NextResponse.json({
        message: 'Image analysis requires OpenAI GPT-4 Vision with credits.'
      })
    }
    
    // Try OpenAI first (text-only)
    if (apiKey && !apiKey.includes('your_')) {
      try {
        // Build conversation context with analytical prompt
        const messages = [
          {
            role: 'system',
            content: `You are a helpful AI assistant for Qorix. Be concise and direct. Your response must be 30-50 words maximum. Answer the question directly without unnecessary preamble.`
          },
          ...history.map((msg: { role: string; content: string }) => ({
            role: msg.role,
            content: msg.content
          })),
          {
            role: 'user',
            content: message
          }
        ]

        // Call OpenAI API
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages,
            max_tokens: 100,
            temperature: 0.7
          })
        })

        if (response.ok) {
          const data = await response.json()
          const aiMessage = data.choices[0]?.message?.content || 'Sorry, I could not generate a response.'
          return NextResponse.json({ message: aiMessage })
        }
      } catch (openaiError) {
        console.log('OpenAI error, trying Ollama...')
      }
    }


    // If no AI service available, return a demo response
     const demoResponses = [
       "To get real AI responses, add credits to your OpenAI account.",
       "For actual AI answers, add funds to your OpenAI API key. Qorix helps with instant answers and practice questions!",
       "I'm running in demo mode. Add funds to your OpenAI API key for full AI functionality."
     ]
    
    const randomResponse = demoResponses[Math.floor(Math.random() * demoResponses.length)]
    return NextResponse.json({ message: randomResponse, demo: true })

  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json({
      error: 'Internal server error'
    }, { status: 500 })
  }
}
