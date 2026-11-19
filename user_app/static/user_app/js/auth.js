
const registerForm = document.querySelector('#registerForm');
const loginForm = document.querySelector('#loginForm');
const verifyForm = document.querySelector('#verificateForm');

const openRegister = document.querySelector('#openRegister');
const openLogin = document.querySelector('#openLogin');

const authCard = registerForm?.closest('div');
const verifyCard = verifyForm?.closest('div');

function getMessageBox(form) {
    if (!form) return null;

    let box = form.querySelector('.form-message');

    if (!box) {
        box = document.createElement('p');
        box.className = 'form-message';
        box.setAttribute('role', 'alert');
        box.setAttribute('aria-live', 'polite');

        box.style.display = 'none';
        box.style.margin = '12px 0 0';
        box.style.padding = '0';
        box.style.background = 'none';
        box.style.border = 'none';
        box.style.color = '#b42318';
        box.style.fontSize = '13px';
        box.style.textAlign = 'center';

        form.appendChild(box);
    }

    return box;
}

function clearErrors(form) {
    const box = getMessageBox(form);

    if (box) {
        box.textContent = '';
        box.style.display = 'none';
    }
}

function showErrors(form, errors) {
    const box = getMessageBox(form);

    if (!box) return;

    const messages = Object.values(errors ?? {})
        .flat()
        .map(error => typeof error === 'string' ? error : error.message)
        .filter(Boolean);

    box.textContent = messages.length
        ? messages.join(' ')
        : 'Сталася помилка. Спробуйте ще раз.';

    box.style.display = 'block';
}

function showForm(formToShow) {
    [registerForm, loginForm, verifyForm].forEach(form => {
        form?.classList.remove('opened-form');
        clearErrors(form);
    });

    if (formToShow === verifyForm) {
        if (authCard && authCard !== verifyCard) {
            authCard.style.display = 'none';
        }

        if (verifyCard) {
            verifyCard.style.display = '';
        }

        verifyForm?.classList.add('opened-form');
    } else {
        if (verifyCard && authCard !== verifyCard) {
            verifyCard.style.display = 'none';
        }

        if (authCard) {
            authCard.style.display = '';
        }

        formToShow?.classList.add('opened-form');
    }
}

showForm(registerForm);

function setLoading(form, loading) {
    const button = form?.querySelector('button[type="submit"]');

    if (button) {
        button.disabled = loading;
    }
}

async function sendForm(form) {
    const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form)
    });

    return await response.json();
}

registerForm?.addEventListener('submit', async event => {
    event.preventDefault();

    clearErrors(registerForm);
    setLoading(registerForm, true);

    try {
        const result = await sendForm(registerForm);

        if (result.success) {
            showForm(verifyForm);
            return;
        }

        showErrors(registerForm, result.errors);
    } catch (error) {
        showErrors(registerForm, {
            general: [
                'Не вдалося надіслати форму. Перевірте підключення до інтернету.'
            ]
        });
    } finally {
        setLoading(registerForm, false);
    }
});

loginForm?.addEventListener('submit', async event => {
    event.preventDefault();

    clearErrors(loginForm);
    setLoading(loginForm, true);

    try {
        const result = await sendForm(loginForm);

        if (result.success) {
            window.location.href = '/main/';
            return;
        }

        showErrors(loginForm, result.errors);
    } catch (error) {
        showErrors(loginForm, {
            general: [
                'Не вдалося виконати вхід. Перевірте підключення до інтернету.'
            ]
        });
    } finally {
        setLoading(loginForm, false);
    }
});

verifyForm?.addEventListener('submit', async event => {
    event.preventDefault();

    clearErrors(verifyForm);
    updateCode();

    if (!combinedCode || combinedCode.value.length !== 6) {
        showErrors(verifyForm, {
            code: ['Введіть повний 6-значний код підтвердження.']
        });

        codeInputs.find(input => !input.value)?.focus();
        return;
    }

    setLoading(verifyForm, true);

    try {
        const result = await sendForm(verifyForm);

        if (!result.success) {
            showErrors(verifyForm, result.errors);
            return;
        }

        verifyForm.reset();
        showForm(loginForm);
    } catch (error) {
        showErrors(verifyForm, {
            general: [
                'Не вдалося перевірити код. Спробуйте ще раз.'
            ]
        });
    } finally {
        setLoading(verifyForm, false);
    }
});

[registerForm, loginForm, verifyForm].forEach(form => {
    form?.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', () => {
            clearErrors(form);
        });
    });
});

openLogin?.addEventListener('click', () => {
    showForm(loginForm);
});

openRegister?.addEventListener('click', () => {
    showForm(registerForm);
});

document.querySelector('#backToRegister')?.addEventListener('click', () => {
    showForm(registerForm);
});

document.querySelectorAll('.eye-toggle').forEach(button => {
    button.addEventListener('click', () => {
        const input = button
            .closest('.password-container')
            ?.querySelector('input');

        const image = button.querySelector('img');

        if (!input || !image) return;

        const showPassword = input.type === 'password';

        input.type = showPassword ? 'text' : 'password';

        image.src = showPassword
            ? '/static/user_app/images/open-eye.png'
            : '/static/user_app/images/eye.png';

        button.classList.toggle('is-hidden', !showPassword);

        button.setAttribute(
            'aria-label',
            showPassword ? 'Приховати пароль' : 'Показати пароль'
        );
    });
});

const codeInputs = [
    ...document.querySelectorAll('.code-digit')
];

const combinedCode = document.querySelector('#verificationCode');

function updateCode() {
    if (!combinedCode) return;

    combinedCode.value = codeInputs
        .map(input => input.value)
        .join('');
}

codeInputs.forEach((input, index) => {
    input.addEventListener('input', () => {
        input.value = input.value
            .replace(/\D/g, '')
            .slice(-1);

        updateCode();

        if (input.value && codeInputs[index + 1]) {
            codeInputs[index + 1].focus();
        }
    });

    input.addEventListener('keydown', event => {
        if (
            event.key === 'Backspace' &&
            !input.value &&
            codeInputs[index - 1]
        ) {
            codeInputs[index - 1].focus();
        }
    });

    input.addEventListener('paste', event => {
        const digits = event.clipboardData
            .getData('text')
            .replace(/\D/g, '')
            .slice(0, 6);

        if (!digits) return;

        event.preventDefault();

        digits.split('').forEach((digit, index) => {
            if (codeInputs[index]) {
                codeInputs[index].value = digit;
            }
        });

        updateCode();
        codeInputs[Math.min(digits.length, 5)]?.focus();
    });
});
