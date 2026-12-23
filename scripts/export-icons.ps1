param([Parameter(Mandatory = $true)][string]$SourcePath)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$projectRoot = Split-Path -Parent $PSScriptRoot
$assetDirectory = Join-Path $projectRoot 'assets'
New-Item -ItemType Directory -Path $assetDirectory -Force | Out-Null
$sourceImage = [System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $SourcePath).Path)
$iconFrames = [System.Collections.Generic.List[byte[]]]::new()

try {
    foreach ($size in @(16, 32, 48, 180, 192, 512)) {
        $bitmap = [System.Drawing.Bitmap]::new($size, $size)
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $stream = [System.IO.MemoryStream]::new()
        try {
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.DrawImage($sourceImage, 0, 0, $size, $size)
            $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
            $bytes = $stream.ToArray()
            if ($size -le 48) { $iconFrames.Add($bytes) }
            $fileName = switch ($size) {
                32 { 'favicon-32.png' }
                180 { 'apple-touch-icon.png' }
                192 { 'icon-192.png' }
                512 { 'icon-512.png' }
            }
            if ($fileName) { [System.IO.File]::WriteAllBytes((Join-Path $assetDirectory $fileName), $bytes) }
        } finally {
            $stream.Dispose()
            $graphics.Dispose()
            $bitmap.Dispose()
        }
    }
} finally {
    $sourceImage.Dispose()
}

$iconPath = Join-Path $projectRoot 'favicon.ico'
$iconStream = [System.IO.File]::Create($iconPath)
$writer = [System.IO.BinaryWriter]::new($iconStream)
try {
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]$iconFrames.Count)
    $offset = 6 + 16 * $iconFrames.Count
    $sizes = @(16, 32, 48)
    for ($index = 0; $index -lt $iconFrames.Count; $index++) {
        $writer.Write([byte]$sizes[$index])
        $writer.Write([byte]$sizes[$index])
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([uint16]1)
        $writer.Write([uint16]32)
        $writer.Write([uint32]$iconFrames[$index].Length)
        $writer.Write([uint32]$offset)
        $offset += $iconFrames[$index].Length
    }
    foreach ($frame in $iconFrames) { $writer.Write([byte[]]$frame) }
} finally {
    $writer.Dispose()
}
Write-Output 'Exported favicon.ico and 32px, 180px, 192px, 512px PNG icons.'
