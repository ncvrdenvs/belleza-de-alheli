import Link from 'next/link';
import './not-found.css';

export default function NotFound() {
    return (
        <div className="not-found-container">
            <div className="not-found-content">
                <h1 className="glitch-text" data-text="404 NOT FOUND">
                    404<br />NOT FOUND
                </h1>
                <div className="illustration-container">
                    <svg className="surprise-lines" viewBox="0 0 50 30" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M10 25C10 25 15 5 25 5C35 5 40 25 40 25" stroke="#6a2c70" strokeWidth="3" strokeLinecap="round"/>
                        <path d="M20 15C20 15 22.5 10 25 10C27.5 10 30 15 30 15" stroke="#6a2c70" strokeWidth="3" strokeLinecap="round"/>
                    </svg>
                    <svg className="person-illustration" viewBox="0 0 300 300" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M100 100C100 70 120 50 150 50C180 50 200 70 200 100V150H100V100Z" fill="#C47F63"/>
                        <circle cx="150" cy="110" r="40" fill="#F4D0B0"/>
                        <circle cx="135" cy="110" r="4" fill="black"/>
                        <circle cx="165" cy="110" r="4" fill="black"/>
                        <path d="M145 125Q150 130 155 125" stroke="black" strokeWidth="2" strokeLinecap="round"/>
                        <path d="M100 150L80 280H220L200 150H100Z" fill="#FFD56F"/>
                        <path d="M80 180L60 230C60 230 50 250 70 250H85" stroke="#F4D0B0" strokeWidth="15" strokeLinecap="round"/>
                        <path d="M220 180L240 230C240 230 250 250 230 250H215" stroke="#F4D0B0" strokeWidth="15" strokeLinecap="round"/>
                        <rect x="75" y="180" width="150" height="100" rx="5" fill="white" stroke="#6a2c70" strokeWidth="3"/>
                    </svg>
                    <div className="sign-text">Oops!</div>
                </div>
                <Link href="/" className="home-button">
                    Volver al inicio
                </Link>
            </div>
        </div>
    );
}
