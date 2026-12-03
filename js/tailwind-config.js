tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                mono: ['JetBrains Mono', 'monospace'],
            },
            colors: {
                darkbg: '#0B0F17',
                darkcard: 'rgba(18, 24, 38, 0.7)',
                pastelOrange: {
                    400: '#FB923C',
                    500: '#F97316',
                    glow: 'rgba(249, 115, 22, 0.25)'
                },
                mintBlue: {
                    300: '#5EEAD4',
                    400: '#2DD4BF',
                    glow: 'rgba(45, 212, 191, 0.25)'
                }
            },
            backgroundImage: {
                'gradient-accent': 'linear-gradient(135deg, #FB923C 0%, #2DD4BF 100%)',
                'gradient-text': 'linear-gradient(135deg, #FFC09F 0%, #A5F3FC 100%)',
                'gradient-card': 'linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)',
            }
        }
    }
}
