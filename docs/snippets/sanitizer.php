<?php
// composer require symfony/html-sanitizer:^7.4

use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

// Exactly the tags and attributes <writeon-editor> produces. Anything
// else (scripts, event handlers, style, iframes, forms) is removed.
function writeon_sanitizer(): HtmlSanitizer
{
    return new HtmlSanitizer(writeon_sanitizer_config());
}

// The configuration, to extend (for example with videos) before use.
function writeon_sanitizer_config(): HtmlSanitizerConfig
{
    return (new HtmlSanitizerConfig())
        ->allowElement('p')
        ->allowElement('h1')
        ->allowElement('h2')
        ->allowElement('h3')
        ->allowElement('strong')
        ->allowElement('em')
        ->allowElement('u')
        ->allowElement('s')
        ->allowElement('br')
        ->allowElement('blockquote')
        ->allowElement('div')
        ->allowElement('code', ['class'])
        ->allowElement('pre', ['data-language'])
        ->allowElement('a', ['href', 'title'])
        ->forceAttribute('a', 'rel', 'noopener noreferrer nofollow')
        ->allowElement('ul', ['data-type'])
        ->allowElement('ol', ['start'])
        ->allowElement('li', ['data-type', 'data-checked'])
        ->allowElement('span', ['data-type', 'data-id', 'data-label'])
        ->allowElement('img', ['src', 'alt', 'title', 'width', 'height', 'data-alt-missing'])
        ->allowElement('table')
        ->allowElement('tbody')
        ->allowElement('tr')
        ->allowElement('th', ['colspan', 'rowspan', 'data-colwidth'])
        ->allowElement('td', ['colspan', 'rowspan', 'data-colwidth'])
        ->allowLinkSchemes(['http', 'https', 'mailto', 'tel'])
        ->allowRelativeLinks()
        ->allowMediaSchemes(['http', 'https'])
        ->allowRelativeMedias()
        ->withMaxInputLength(1_000_000);
}
