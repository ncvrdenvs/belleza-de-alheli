export function applyTheme(theme: 'light' | 'dark', newColors: Record<string, string>) {
  const root = document.documentElement;
  
  // Create a temporary style element
  let styleElement = document.getElementById('dynamic-theme-styles');
  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.id = 'dynamic-theme-styles';
    document.head.appendChild(styleElement);
  }

  // Construct the CSS rule for the current theme
  const themeSelector = theme === 'dark' ? '.dark' : ':root';
  let cssText = `${themeSelector} {\n`;
  for (const [variable, value] of Object.entries(newColors)) {
    if (variable.startsWith('--')) {
      cssText += `  ${variable}: ${value};\n`;
    }
  }
  cssText += '}\n';

  // To update, we read the existing styles and replace the relevant part
  let existingStyles = styleElement.innerHTML;
  const themeRegex = new RegExp(`${themeSelector} \\{[^\\}]*\\}`, 's');
  
  if (themeRegex.test(existingStyles)) {
    existingStyles = existingStyles.replace(themeRegex, cssText);
  } else {
    existingStyles += `\n${cssText}`;
  }

  styleElement.innerHTML = existingStyles;
}
