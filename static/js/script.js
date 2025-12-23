document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const textDisplay = document.getElementById('text-to-type');
    const textInput = document.getElementById('text-input');
    const timerElement = document.getElementById('timer');
    const wpmElement = document.getElementById('wpm');
    const accuracyElement = document.getElementById('accuracy');
    const startBtn = document.getElementById('start-btn');
    const resetBtn = document.getElementById('reset-btn');
    const resultsSection = document.getElementById('results');
    const finalWpmElement = document.getElementById('final-wpm');
    const finalAccuracyElement = document.getElementById('final-accuracy');
    const totalErrorsElement = document.getElementById('total-errors');
    
    // State
    let timer;
    let timeLeft = 60;
    let isTyping = false;
    let startTime;
    let originalText = '';
    let currentCharIndex = 0;
    let errors = 0;
    let correctChars = 0;
    
    // Initialize
    fetchNewText();
    
    // Add ripple effect to buttons
    function createRipple(event) {
        const button = event.currentTarget;
        const circle = document.createElement('span');
        const diameter = Math.max(button.clientWidth, button.clientHeight);
        const radius = diameter / 2;
        
        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
        circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
        circle.classList.add('ripple');
        
        const ripple = button.getElementsByClassName('ripple')[0];
        if (ripple) {
            ripple.remove();
        }
        
        button.appendChild(circle);
    }
    
    // Add ripple effect to all buttons
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('click', createRipple);
    });
    
    // Fetch new text from server
    async function fetchNewText() {
        try {
            const response = await fetch('/get_text');
            const data = await response.json();
            originalText = data.text;
            displayText(originalText);
        } catch (error) {
            console.error('Error fetching text:', error);
            originalText = "The quick brown fox jumps over the lazy dog. This is a sample text for typing practice.";
            displayText(originalText);
        }
    }
    
    // Display text with animation
    function displayText(text) {
        textDisplay.innerHTML = '';
        const words = text.split(' ');
        const fragment = document.createDocumentFragment();
        let charIndex = 0;
        
        words.forEach((word, wordIndex) => {
            const wordSpan = document.createElement('span');
            wordSpan.className = 'word';
            
            // Add each character with its own span
            word.split('').forEach(char => {
                const charSpan = document.createElement('span');
                charSpan.className = 'char';
                charSpan.setAttribute('data-index', charIndex++);
                charSpan.textContent = char;
                wordSpan.appendChild(charSpan);
            });
            
            fragment.appendChild(wordSpan);
            
            // Add space after word (except after last word)
            if (wordIndex < words.length - 1) {
                const spaceSpan = document.createElement('span');
                spaceSpan.className = 'char space';
                spaceSpan.setAttribute('data-index', charIndex++);
                spaceSpan.textContent = ' ';
                fragment.appendChild(spaceSpan);
            }
        });
        
        textDisplay.appendChild(fragment);
        
        // Highlight first character
        const firstChar = textDisplay.querySelector('.char');
        if (firstChar) {
            firstChar.classList.add('current');
        }
    }
    
    // Start typing test
    function startTest() {
        if (isTyping) return;
        
        // Reset state
        isTyping = true;
        timeLeft = 60;
        currentCharIndex = 0;
        errors = 0;
        correctChars = 0;
        
        // Update UI
        updateTimer();
        textInput.value = '';
        textInput.disabled = false;
        textInput.focus();
        startBtn.disabled = true;
        resultsSection.style.display = 'none';
        
        // Show only timer
        document.getElementById('wpm-container').style.display = 'none';
        document.getElementById('accuracy-container').style.display = 'none';
        
        // Start timer
        startTime = Date.now();
        timer = setInterval(updateTimer, 1000);
    }
    
    // Update timer
    function updateTimer() {
        timeLeft--;
        
        if (timeLeft <= 0) {
            endTest();
            return;
        }
        
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerElement.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    }
    
    // End typing test
    function endTest() {
        clearInterval(timer);
        isTyping = false;
        textInput.disabled = true;
        startBtn.disabled = false;
        
        // Calculate results
        const timeTaken = (60 - timeLeft) || 1; // Avoid division by zero
        const wordsTyped = (currentCharIndex / 5);
        const minutes = timeTaken / 60;
        const wpm = Math.round(wordsTyped / minutes);
        
        // Show results
        showResults({
            wpm: wpm,
            accuracy: Math.round((correctChars / (correctChars + errors)) * 100) || 0,
            errors: errors,
            correct_chars: correctChars,
            total_typed: currentCharIndex
        });
    }
    
    // Show results with chart
    function showResults(data) {
        // Update WPM and accuracy
        wpmElement.textContent = data.wpm;
        accuracyElement.textContent = `${data.accuracy}%`;
        
        // Show WPM and accuracy containers
        document.getElementById('wpm-container').style.display = 'block';
        document.getElementById('accuracy-container').style.display = 'block';
        
        // Update final results
        finalWpmElement.textContent = data.wpm;
        finalAccuracyElement.textContent = `${data.accuracy}%`;
        totalErrorsElement.textContent = data.errors;
        
        // Show results section with animation
        resultsSection.style.display = 'block';
        resultsSection.style.animation = 'fadeIn 0.5s ease-out';
        
        // Scroll to results
        setTimeout(() => {
            resultsSection.scrollIntoView({ behavior: 'smooth' });
        }, 100);
        
        // Create chart if Chart.js is available
        if (typeof Chart !== 'undefined') {
            createResultsChart(data);
        }
    }
    
    // Create results chart
    function createResultsChart(data) {
        const ctx = document.getElementById('resultsChart').getContext('2d');
        const totalChars = data.total_typed || 1;
        const correctPercentage = (data.correct_chars / totalChars) * 100;
        const errorPercentage = (data.errors / totalChars) * 100;
        
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Correct', 'Errors'],
                datasets: [{
                    data: [correctPercentage, errorPercentage],
                    backgroundColor: ['#4cc9f0', '#ff6b6b'],
                    borderWidth: 0,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            font: {
                                family: 'Poppins, sans-serif',
                                size: 14
                            },
                            padding: 20
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleFont: {
                            family: 'Poppins, sans-serif',
                            size: 14
                        },
                        bodyFont: {
                            family: 'Poppins, sans-serif',
                            size: 14
                        },
                        padding: 12,
                        displayColors: false
                    }
                },
                animation: {
                    animateScale: true,
                    animateRotate: true
                }
            }
        });
    }
    
    // Reset test
    function resetTest() {
        // Stop timer
        clearInterval(timer);
        
        // Reset state
        isTyping = false;
        timeLeft = 60;
        currentCharIndex = 0;
        errors = 0;
        correctChars = 0;
        
        // Update UI
        updateTimer();
        textInput.value = '';
        textInput.disabled = true;
        startBtn.disabled = false;
        
        // Hide results and stats
        resultsSection.style.display = 'none';
        document.getElementById('wpm-container').style.display = 'none';
        document.getElementById('accuracy-container').style.display = 'none';
        
        // Reset timer style
        timerElement.style.animation = '';
        timerElement.style.color = '';
        
        // Clear any highlighting
        const spans = textDisplay.querySelectorAll('.char');
        spans.forEach(span => {
            span.className = 'char';
        });
        
        // Fetch new text
        fetchNewText();
    }
    
    // Handle typing input
    textInput.addEventListener('input', (e) => {
        if (!isTyping) {
            textInput.value = '';
            return;
        }
        
        const inputText = textInput.value;
        const currentChar = inputText[inputText.length - 1];
        const allChars = textDisplay.querySelectorAll('.char');
        const currentCharElement = allChars[currentCharIndex];
        
        // If backspace, move back one character
        if (inputText.length < currentCharIndex) {
            // Remove current class from all characters
            allChars.forEach(char => char.classList.remove('current'));
            
            currentCharIndex = inputText.length;
            
            // Set current class to the new current character
            if (currentCharIndex >= 0) {
                allChars[currentCharIndex]?.classList.add('current');
            }
            
            return;
        }
        
        // Check if we've reached the end of the text
        if (currentCharIndex >= originalText.length) {
            endTest();
            return;
        }
        
        // Check if the typed character matches the current character
        if (currentChar === originalText[currentCharIndex]) {
            // Correct character
            currentCharElement.classList.remove('current', 'incorrect');
            currentCharElement.classList.add('correct');
            correctChars++;
        } else {
            // Incorrect character
            currentCharElement.classList.remove('current');
            currentCharElement.classList.add('incorrect');
            errors++;
            
            // Add shake animation to the incorrect character
            currentCharElement.style.animation = 'shake 0.3s ease-in-out';
            setTimeout(() => {
                currentCharElement.style.animation = '';
            }, 300);
        }
        
        // Move to next character
        currentCharIndex++;
        
        // Remove current class from all characters first
        allChars.forEach(char => char.classList.remove('current'));
        
        // Highlight next character if it exists
        if (currentCharIndex < originalText.length) {
            const nextChar = allChars[currentCharIndex];
            if (nextChar) {
                nextChar.classList.add('current');
                
                // Scroll to keep current character in view
                nextChar.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                    inline: 'center'
                });
            }
        }
        
        // Update WPM and accuracy in real-time
        const timeElapsed = (Date.now() - startTime) / 1000 / 60; // in minutes
        const wordsTyped = (currentCharIndex / 5);
        const wpm = Math.round(wordsTyped / timeElapsed) || 0;
        const accuracy = Math.round((correctChars / currentCharIndex) * 100) || 0;
        
        wpmElement.textContent = wpm;
        accuracyElement.textContent = `${accuracy}%`;
    });
    
    // Event listeners
    startBtn.addEventListener('click', startTest);
    resetBtn.addEventListener('click', resetTest);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Start test with Enter
        if (e.key === 'Enter' && !isTyping) {
            e.preventDefault();
            startTest();
        }
        // Reset with Escape
        else if (e.key === 'Escape') {
            resetTest();
        }
    });
    
    // Prevent typing when not started
    textInput.addEventListener('focus', () => {
        if (!isTyping) {
            textInput.blur();
        }
    });
});