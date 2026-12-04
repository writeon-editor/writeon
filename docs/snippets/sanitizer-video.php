<?php
// Videos of video() on top of writeon_sanitizer_config() (sanitizer.php).
// composer require symfony/html-sanitizer:^7.4

use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;
use Symfony\Component\HtmlSanitizer\Visitor\AttributeSanitizer\AttributeSanitizerInterface;

// One pattern per provider: exactly the player addresses its embed() makes.
// Add a line when you add a provider with defineVideoProvider().
const WRITEON_VIDEO_SOURCES = [
    // youtube(): www.youtube-nocookie.com/embed/ID, optional ?start=
    '~^https://www\.youtube-nocookie\.com/embed/[\w-]{11}(\?start=\d{1,6})?$~',
    // vimeo(): player.vimeo.com/video/ID, optional h= (unlisted), dnt=1, #t=
    '~^https://player\.vimeo\.com/video/\d{1,12}(\?(h=[\da-f]{6,32}&)?dnt=1|\?h=[\da-f]{6,32})?(#t=\d{1,6}s)?$~',
];

// Removes an <iframe src> that is not one of those addresses, whatever else
// allows it: a frame can only show your providers' players.
final class WriteonVideoSource implements AttributeSanitizerInterface
{
    public function getSupportedElements(): ?array
    {
        return ['iframe'];
    }

    public function getSupportedAttributes(): ?array
    {
        return ['src'];
    }

    public function sanitizeAttribute(string $element, string $attribute, string $value, HtmlSanitizerConfig $config): ?string
    {
        foreach (WRITEON_VIDEO_SOURCES as $pattern) {
            if (preg_match($pattern, $value) === 1) {
                return $value;
            }
        }

        return null;
    }
}

function writeon_video_sanitizer(): HtmlSanitizer
{
    $config = writeon_sanitizer_config()
        // The wrapper keeps the provider and id, which the editor reads back.
        ->allowElement('div', ['data-video-provider', 'data-video-id', 'data-video-start', 'data-title-missing'])
        ->allowElement('iframe', ['src', 'title', 'loading', 'allowfullscreen'])
        // Set by the server, whatever the input says.
        ->forceAttribute('iframe', 'sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox')
        ->forceAttribute('iframe', 'allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen')
        ->forceAttribute('iframe', 'referrerpolicy', 'strict-origin-when-cross-origin')
        ->withAttributeSanitizer(new WriteonVideoSource());

    return new HtmlSanitizer($config);
}
