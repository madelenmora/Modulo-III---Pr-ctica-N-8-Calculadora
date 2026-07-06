document.addEventListener('DOMContentLoaded', () => {
    // Elementos del DOM
    const inputA = document.getElementById('num-a');
    const inputB = document.getElementById('num-b');
    const opDisplay = document.getElementById('op-display');
    const resultDisplay = document.getElementById('result-display');
    const errorBubble = document.getElementById('error-bubble');
    const errorText = document.getElementById('error-text');
    const calcScreen = document.getElementById('calc-screen');
    const wrapperA = document.getElementById('wrapper-a');
    const wrapperB = document.getElementById('wrapper-b');

    // Teclado y Controles
    const numKeys = document.querySelectorAll('.num-key');
    const opKeys = document.querySelectorAll('.op-key');
    const btnEquals = document.getElementById('btn-equals');
    const btnClear = document.getElementById('btn-clear');
    const btnBackspace = document.getElementById('btn-backspace');

    // Elementos del Historial
    const historyList = document.getElementById('history-list');
    const historyEmpty = document.getElementById('history-empty');
    const historyActions = document.getElementById('history-actions');
    const btnClearHistory = document.getElementById('btn-clear-history');

    // Variables de Estado
    let lastFocusedInput = inputA;
    let currentOperator = '+';
    let history = JSON.parse(localStorage.getItem('doodle_calc_history')) || [];

    // Inicializar Página
    inputA.focus();
    renderHistory();
    updateFocusUI();

    // Rastrear qué campo de entrada está activo
    [inputA, inputB].forEach(input => {
        input.addEventListener('focus', () => {
            lastFocusedInput = input;
            updateFocusUI();
            hideError();
        });

        // Evitar escribir caracteres no numéricos mediante el teclado (excepto signos y punto decimal)
        input.addEventListener('keypress', (e) => {
            const allowedChars = /[0-9.\-]/;
            if (!allowedChars.test(e.key)) {
                e.preventDefault();
            }

            // Evitar múltiples puntos decimales
            if (e.key === '.' && input.value.includes('.')) {
                e.preventDefault();
            }

            // Evitar el signo menos en cualquier lugar excepto al principio
            if (e.key === '-' && input.value.length > 0) {
                e.preventDefault();
            }
        });
    });

    // Actualizar el estilo de la interfaz de los contenedores de entrada activos
    function updateFocusUI() {
        if (lastFocusedInput === inputA) {
            wrapperA.classList.add('active-input-indicator');
            wrapperB.classList.remove('active-input-indicator');
        } else {
            wrapperB.classList.add('active-input-indicator');
            wrapperA.classList.remove('active-input-indicator');
        }
    }

    // Clics en los Números/Puntos del Teclado
    numKeys.forEach(btn => {
        btn.addEventListener('click', () => {
            const value = btn.getAttribute('data-val');
            insertAtCursor(lastFocusedInput, value);
            lastFocusedInput.focus();
            hideError();
        });
    });

    // Clics en los Operadores del Teclado
    opKeys.forEach(btn => {
        btn.addEventListener('click', () => {
            const op = btn.getAttribute('data-op');

            // Manejo especial: si se hace clic en '-' y la entrada activa está vacía, se trata como signo negativo
            if (op === '-' && lastFocusedInput.value === '') {
                insertAtCursor(lastFocusedInput, '-');
                lastFocusedInput.focus();
                return;
            }

            // De lo contrario, cambiar el operador activo y enfocar el Valor B
            updateOperator(op);
            inputB.focus();
            hideError();
        });
    });

    // Clic en el Botón de Igual
    btnEquals.addEventListener('click', () => {
        calculate();
    });

    // Clic en el Botón de Limpiar (C)
    btnClear.addEventListener('click', () => {
        clearCalculator();
    });

    // Clic en el Botón de Borrar (⌫)
    btnBackspace.addEventListener('click', () => {
        deleteLastCharacter();
    });

    // Clic en Limpiar Historial
    btnClearHistory.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('doodle_calc_history');
        renderHistory();
    });

    // Interceptar atajos del teclado físico
    document.addEventListener('keydown', (e) => {
        // No interceptar si el foco no está en las entradas de nuestra aplicación
        if (document.activeElement !== inputA && document.activeElement !== inputB) {
            // Pero permitir atajos si nada más tiene foco específico
            if (document.activeElement.tagName === 'BODY') {
                lastFocusedInput.focus();
            } else {
                return;
            }
        }

        if (e.key === 'Enter') {
            e.preventDefault();
            calculate();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            clearCalculator();
        } else if (['+', '*', '/'].includes(e.key)) {
            e.preventDefault();
            const op = e.key;
            updateOperator(op);
            inputB.focus();
        } else if (e.key === '-') {
            // Solo cambiar al operador si no se intenta escribir un signo negativo
            if (lastFocusedInput.value !== '') {
                e.preventDefault();
                updateOperator('-');
                inputB.focus();
            }
        }
    });

    // --- Funciones Auxiliares ---

    // Insertar carácter en la posición del cursor en la entrada de texto
    function insertAtCursor(input, value) {
        // Evitar múltiples puntos decimales
        if (value === '.' && input.value.includes('.')) {
            return;
        }

        // Evitar múltiples signos negativos
        if (value === '-' && (input.value.includes('-') || input.selectionStart > 0)) {
            return;
        }

        const start = input.selectionStart;
        const end = input.selectionEnd;
        const text = input.value;

        input.value = text.slice(0, start) + value + text.slice(end);

        // Restaurar la posición del cursor
        input.selectionStart = input.selectionEnd = start + value.length;
    }

    // Borrar el último carácter
    function deleteLastCharacter() {
        const input = lastFocusedInput;
        const start = input.selectionStart;
        const end = input.selectionEnd;

        if (start !== end) {
            // Borrar la selección
            input.value = input.value.slice(0, start) + input.value.slice(end);
            input.selectionStart = input.selectionEnd = start;
        } else if (start > 0) {
            // Borrar el carácter anterior al cursor
            input.value = input.value.slice(0, start - 1) + input.value.slice(start);
            input.selectionStart = input.selectionEnd = start - 1;
        }
        input.focus();
        hideError();
    }

    // Actualizar la Visualización del Operador
    function updateOperator(op) {
        currentOperator = op;
        let displayOp = op;
        if (op === '*') displayOp = '×';
        if (op === '/') displayOp = '÷';
        opDisplay.textContent = displayOp;
    }

    // Limpiar el Estado de la Calculadora
    function clearCalculator() {
        inputA.value = '';
        inputB.value = '';
        updateOperator('+');
        resultDisplay.textContent = '?';
        hideError();
        inputA.focus();
    }

    // Ocultar la burbuja de error
    function hideError() {
        errorBubble.classList.add('hidden');
        calcScreen.classList.remove('shake-element');
        wrapperA.classList.remove('shake-element');
        wrapperB.classList.remove('shake-element');
    }

    // Mostrar la burbuja de error con animación de sacudida
    function showError(message, targetInput = null) {
        errorText.textContent = message;
        errorBubble.classList.remove('hidden');

        // Activar la animación de sacudida
        calcScreen.classList.add('shake-element');
        if (targetInput) {
            const wrapper = targetInput === inputA ? wrapperA : wrapperB;
            wrapper.classList.add('shake-element');
        }

        // Quitar las clases de sacudida tras completarse la animación para permitir reactivarla
        setTimeout(() => {
            calcScreen.classList.remove('shake-element');
            wrapperA.classList.remove('shake-element');
            wrapperB.classList.remove('shake-element');
        }, 400);
    }

    // Validar una cadena de entrada individual
    function validateVal(valStr) {
        if (!valStr || valStr.trim() === '') {
            return { isValid: false, reason: 'empty' };
        }
        const val = Number(valStr);
        if (isNaN(val) || !isFinite(val)) {
            return { isValid: false, reason: 'nan' };
        }
        return { isValid: true, value: val };
    }

    // Computación Principal (Cálculo)
    function calculate() {
        hideError();

        const rawA = inputA.value;
        const rawB = inputB.value;

        // Validar el Valor A
        const validationA = validateVal(rawA);
        if (!validationA.isValid) {
            const msg = validationA.reason === 'empty' ? '¡El Valor A está vacío!' : '¡El Valor A no es un número!';
            showError(msg, inputA);
            inputA.focus();
            return;
        }

        // Validar el Valor B
        const validationB = validateVal(rawB);
        if (!validationB.isValid) {
            const msg = validationB.reason === 'empty' ? '¡El Valor B está vacío!' : '¡El Valor B no es un número!';
            showError(msg, inputB);
            inputB.focus();
            return;
        }

        const numValA = validationA.value;
        const numValB = validationB.value;
        let result = 0;

        // Realizar el cálculo
        switch (currentOperator) {
            case '+':
                result = numValA + numValB;
                break;
            case '-':
                result = numValA - numValB;
                break;
            case '*':
                result = numValA * numValB;
                break;
            case '/':
                if (numValB === 0) {
                    showError('¡No se puede dividir entre cero!', inputB);
                    inputB.focus();
                    return;
                }
                result = numValA / numValB;
                break;
            default:
                showError('Operador desconocido');
                return;
        }

        // Evitar problemas de precisión de punto flotante (por ejemplo, 0.1 + 0.2)
        // Redondear a 10 decimales y convertir de vuelta para eliminar ceros a la derecha
        const finalResult = Number(result.toFixed(10));
        resultDisplay.textContent = finalResult;

        // Agregar al historial
        addHistoryItem(numValA, currentOperator, numValB, finalResult);
    }

    // Agregar cálculos a la Lista de Historial
    function addHistoryItem(valA, op, valB, result) {
        let displayOp = op;
        if (op === '*') displayOp = '×';
        if (op === '/') displayOp = '÷';

        const newItem = {
            id: Date.now(),
            valA,
            valB,
            op,
            displayOp,
            result
        };

        // Agregar al inicio de la lista de historial
        history.unshift(newItem);

        // Limitar el historial a 15 elementos para mantenerlo limpio
        if (history.length > 15) {
            history.pop();
        }

        // Persistir en el almacenamiento local (localStorage)
        localStorage.setItem('doodle_calc_history', JSON.stringify(history));

        renderHistory();
    }

    // Renderizar la lista de historial dentro de la libreta
    function renderHistory() {
        historyList.innerHTML = '';

        if (history.length === 0) {
            historyEmpty.classList.remove('hidden');
            historyActions.classList.add('hidden');
            return;
        }

        historyEmpty.classList.add('hidden');
        historyActions.classList.remove('hidden');

        history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-item';

            // Formatear la expresión del elemento de historial: p. ej., "5 + 3 ="
            li.innerHTML = `
                <span class="history-expr">${item.valA} ${item.displayOp} ${item.valB} =</span>
                <span class="history-res">${item.result}</span>
            `;

            // Hacer clic para reutilizar el elemento de historial
            li.addEventListener('click', () => {
                inputA.value = item.valA;
                inputB.value = item.valB;
                updateOperator(item.op);
                resultDisplay.textContent = item.result;
                hideError();
                inputA.focus();
            });

            historyList.appendChild(li);
        });
    }
});
