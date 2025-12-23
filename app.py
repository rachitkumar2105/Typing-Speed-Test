from flask import Flask, render_template, jsonify, request, session
import random
import os
from texts import TEXTS

app = Flask(__name__)

# Configuration
app.secret_key = os.urandom(24)
app.config['SESSION_TYPE'] = 'filesystem'

# Shuffle texts to ensure randomness
random.shuffle(TEXTS)

@app.route('/')
def index():
    session['text_index'] = 0
    return render_template('index.html')

@app.route('/get_text')
def get_text():
    if 'text_index' not in session:
        session['text_index'] = 0
    
    text_index = session['text_index']
    text = TEXTS[text_index]
    
    session['text_index'] = (text_index + 1) % len(TEXTS)
    return jsonify({'text': text})

@app.route('/calculate_wpm', methods=['POST'])
def calculate_wpm():
    data = request.json
    typed_text = data.get('typed_text', '')
    original_text = data.get('original_text', '')
    time_taken = data.get('time_taken', 1)
    
    words_typed = len(typed_text) / 5
    minutes = time_taken / 60
    wpm = round(words_typed / minutes) if minutes > 0 else 0
    
    typed_length = len(typed_text)
    correct_chars = 0
    errors = 0
    
    for i in range(min(typed_length, len(original_text))):
        if typed_text[i] == original_text[i]:
            correct_chars += 1
        else:
            errors += 1
    
    if typed_length > len(original_text):
        errors += (typed_length - len(original_text))
    
    accuracy = round((correct_chars / typed_length) * 100) if typed_length > 0 else 0
    
    return jsonify({
        'wpm': wpm,
        'accuracy': accuracy,
        'errors': errors,
        'correct_chars': correct_chars,
        'total_typed': typed_length
    })

if __name__ == '__main__':
    app.run(debug=True)