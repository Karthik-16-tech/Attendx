# Vision UI Dashboard - Attendance Tracker

A production-ready, pixel-perfect implementation of the Vision UI Dashboard design.

## Project Structure

```
website/
├── index.html              # Main HTML file
├── css/
│   └── style.css           # Complete stylesheet
├── assets/
│   ├── images/             # Image assets (add as needed)
│   └── icons/              # Icon assets (SVG inline in HTML)
└── README.md               # This file
```

## Features

- **Responsive Design**: Mobile-first approach with breakpoints for tablet and desktop
- **Glassmorphism UI**: Modern glass-effect cards with backdrop blur
- **Dark Theme**: Fully dark themed with cyan/teal accent colors
- **Interactive Table**: Collapsible weekly attendance view
- **Charts**: SVG-based area and bar charts
- **CSS Variables**: Easy theming via CSS custom properties

## Technology Stack

- **HTML5**: Semantic markup with header, nav, main, section elements
- **CSS3**: Flexbox, CSS Grid, CSS Variables, backdrop-filter
- **Vanilla JavaScript**: Minimal JS for table toggle functionality
- **Google Fonts**: Plus Jakarta Sans font family

## Browser Support

- Chrome 76+
- Firefox 70+
- Safari 13+
- Edge 79+

## Customization

### Colors

Edit CSS variables in `:root` section of `css/style.css`:

```css
:root {
    --color-primary: hsl(180, 100%, 50%);
    --color-background: hsl(228, 29%, 7%);
    /* ... more variables */
}
```

### Adding Images

1. Place images in `assets/images/`
2. Reference in HTML: `<img src="assets/images/filename.png" alt="Description">`

### Adding Custom Icons

Icons are currently inline SVGs. To add more:
1. Get SVG code from icon library
2. Place directly in HTML where needed
3. Or save to `assets/icons/` and use `<img>` tag

## Deployment

Simply upload all files to any web server:
- Apache
- Nginx
- GitHub Pages
- Netlify
- Vercel
- Any static hosting

## License

MIT License - Free for personal and commercial use.
