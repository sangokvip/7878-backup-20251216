# ADAM TAROT (Mystic Tarot Guide)

**ADAM TAROT** is an interactive Tarot learning and simulation application. It goes beyond simple divination by offering a deep dive into the structural analysis of Tarot cards, elemental breakdown, numerology insights, and AI-powered readings using Google's Gemini API.

It is designed to be a guide for exploring the subconscious and understanding the wisdom of the Tarot through a modern, tech-enabled interface.

## Key Features

*   **Home (首页):** The landing page introducing the essence of ADAM TAROT.
*   **Structure (系统架构):** A comprehensive breakdown of Tarot structure, including the Fool's Journey and elemental analysis.
*   **Simulation (全牌实战):** An interactive simulation for drawing cards and performing readings, powered by AI for deep interpretation.
*   **Spirit (专属牌灵):** A feature to generate and view your unique card spirit (Card Spirit).
*   **Mystic (神秘西玄):** Explores Western mysticism concepts related to Tarot.
*   **User Dashboard (个人中心):** User account management, credit system for AI readings, and recharge functionality.
*   **About (关于):** Information about the project and its philosophy.

## Technology Stack

*   **Frontend:** React, Vite, TypeScript, Tailwind CSS
*   **Icons:** Lucide React
*   **Charts:** Recharts
*   **AI Integration:** Google Gemini API (`@google/genai`)
*   **Backend / Database:** Supabase (Auth & Database), Netlify Functions
*   **State Management:** React Context API
*   **Routing:** React Router DOM

## Getting Started

Follow these steps to set up the project locally.

### Prerequisites

*   Node.js (v18 or higher recommended)
*   npm or yarn

### Installation

1.  Clone the repository:
    ```bash
    git clone <repository-url>
    cd mystic-tarot-guide
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

### Environment Variables

Create a `.env.local` file in the root directory and add the following environment variables:

```env
# Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Running the Application

To start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`.

### Building for Production

To build the application for production:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Project Structure

*   `src/`: Source code
    *   `components/`: React components
    *   `contexts/`: Context providers (Auth, Toast, etc.)
    *   `lib/`: Library code and utilities (Supabase client, etc.)
    *   `services/`: Service layers (Gemini service, etc.)
    *   `App.tsx`: Main application component
    *   `main.tsx`: Entry point
*   `netlify/`: Netlify serverless functions
*   `public/`: Static assets

## License

Copyright © 2025 ADAM TAROT. All rights reserved.
