import { render } from 'preact';
import { signal } from '@preact/signals';
import { App } from './ui/App';
import { D } from './num/num';
import './ui/style.css';

const honey = signal(D(0));

render(<App honey={honey} />, document.getElementById('app')!);
