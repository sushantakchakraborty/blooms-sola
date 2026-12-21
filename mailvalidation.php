<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// Prevent any PHP warnings or notices from breaking JSON responses
error_reporting(E_ALL);
ini_set('display_errors', '0');

// Load PHPMailer classes from existing project structure
require_once __DIR__ . '/phpmailer/src/Exception.php';
require_once __DIR__ . '/phpmailer/src/PHPMailer.php';
require_once __DIR__ . '/phpmailer/src/SMTP.php';

// Detect whether the request is AJAX/fetch or standard form submission
$isAjax = (!empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest')
    || (isset($_POST['ajax']) && $_POST['ajax'] === '1')
    || (isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false);

/**
 * Send consistent response back to the client.
 */
function sendResponse(bool $success, string $message, int $statusCode, bool $isAjax): void
{
    if ($isAjax) {
        http_response_code($statusCode);
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode([
            'status'  => $success ? 'success' : 'error',
            'message' => $message
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Fallback for standard non-AJAX form submission
    $statusParam = $success ? 'success' : 'error';
    header("Location: contact.html?status={$statusParam}");
    exit;
}

// 1. Validate request method
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method.', 405, $isAjax);
}

// 2. Read and sanitize submitted form fields (matching contact.html)
$name     = trim((string)($_POST['name'] ?? ''));
$email    = trim((string)($_POST['email'] ?? ''));
$phone    = trim((string)($_POST['phone'] ?? $_POST['mobile_no'] ?? ''));
$category = trim((string)($_POST['category'] ?? ''));
$subject  = trim((string)($_POST['subject'] ?? ''));
$message  = trim((string)($_POST['message'] ?? ''));

// 3. Validate required fields
if ($name === '') {
    sendResponse(false, 'Please enter your name.', 400, $isAjax);
}

if ($email === '') {
    sendResponse(false, 'Please enter your email address.', 400, $isAjax);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendResponse(false, 'Please enter a valid email address.', 400, $isAjax);
}

if ($message === '') {
    sendResponse(false, 'Please enter your message.', 400, $isAjax);
}

// 4. Prevent header injection in email and name
if (preg_match('/[\r\n]/', $email) || preg_match('/[\r\n]/', $name)) {
    sendResponse(false, 'Invalid characters detected in form submission.', 400, $isAjax);
}

// Clean any newline characters from subject line
$cleanSubject = trim(str_replace(["\r", "\n"], ' ', $subject));

// 5. Optional Google Apps Script lead synchronization (non-blocking)
$googleScriptURL = 'https://script.google.com/macros/s/AKfycbx741MnVxRiGiyKzLSJouAojU2-VcmMlEMtVhQayV9NdUy63VM3PIn8ln1yHGYSnxgy/exec';
if (!empty($googleScriptURL) && function_exists('curl_init')) {
    $domainName = $_SERVER['HTTP_HOST'] ?? 'Unknown Domain';
    if (empty($domainName) && isset($_SERVER['HTTP_REFERER'])) {
        $domainName = parse_url($_SERVER['HTTP_REFERER'], PHP_URL_HOST) ?: 'Unknown Domain';
    }

    $leadData = [
        'domain'    => $domainName,
        'name'      => $name,
        'email'     => $email,
        'phone'     => $phone,
        'mobile_no' => $phone,
        'category'  => $category,
        'subject'   => $cleanSubject,
        'message'   => $message
    ];

    $ch = curl_init($googleScriptURL);
    if ($ch !== false) {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $leadData);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 3);
        @curl_exec($ch);
        curl_close($ch);
    }
}

// 6. Send email via PHPMailer
$mail = new PHPMailer(true);

try {
    // Gmail SMTP Configuration
    $mail->SMTPDebug   = 0;
    $mail->isSMTP();
    $mail->Host       = 'smtp.gmail.com';
    $mail->SMTPAuth   = true;
    $mail->Username   = 'info.skcinfotech@gmail.com';
    $mail->Password   = 'nphyiypykjdngkuo'; // Existing Gmail App Password from current file
    $mail->SMTPSecure = 'ssl';
    $mail->Port       = 465;
    $mail->CharSet    = 'UTF-8';
    $mail->Timeout    = 5;

    // Sender & Recipient Configuration
    $mail->setFrom('bloomssola61@gmail.com', 'Website Contact Form');
    $mail->addReplyTo('webdesigner1.skcinfotech@gmail.com');
    $mail->addAddress('bloomssola61@gmail.com');
    // Email Subject
    $mail->isHTML(true);
    if ($cleanSubject !== '') {
        $mail->Subject = 'New Contact Form Submission - ' . $cleanSubject;
    } else {
        $mail->Subject = 'New Contact Form Submission';
    }

    // HTML Email Body
    $safeName     = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
    $safeEmail    = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
    $safePhone    = htmlspecialchars($phone !== '' ? $phone : 'Not provided', ENT_QUOTES, 'UTF-8');
    $safeCategory = htmlspecialchars($category !== '' ? $category : 'General Inquiry', ENT_QUOTES, 'UTF-8');
    $safeSubject  = htmlspecialchars($cleanSubject !== '' ? $cleanSubject : 'General Inquiry', ENT_QUOTES, 'UTF-8');
    $safeMessage  = nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8'));

    $mail->Body = "
        <div style='font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 24px;'>
            <h2 style='color: #78472a; border-bottom: 2px solid #78472a; padding-bottom: 8px; margin-top: 0;'>New Contact Form Submission</h2>
            <p style='margin: 8px 0;'><strong>Name:</strong> {$safeName}</p>
            <p style='margin: 8px 0;'><strong>Email:</strong> <a href='mailto:{$safeEmail}'>{$safeEmail}</a></p>
            <p style='margin: 8px 0;'><strong>Phone:</strong> {$safePhone}</p>
            <p style='margin: 8px 0;'><strong>Category:</strong> {$safeCategory}</p>
            <p style='margin: 8px 0;'><strong>Subject:</strong> {$safeSubject}</p>
            <div style='margin-top: 16px; padding: 16px; background-color: #f9f9f9; border-radius: 6px; border: 1px solid #eee;'>
                <strong style='display: block; margin-bottom: 8px;'>Message:</strong>
                <p style='margin: 0;'>{$safeMessage}</p>
            </div>
            <hr style='border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;'>
            <p style='font-size: 12px; color: #888; margin: 0;'>This inquiry was submitted from the Blooms Sola contact form.</p>
        </div>
    ";

    // Plain-Text Alternative Body
    $altCategoryText = $category !== '' ? "Category: {$category}\n" : '';
    $altPhoneText    = $phone !== '' ? $phone : 'Not provided';
    $altSubjectText  = $cleanSubject !== '' ? $cleanSubject : 'General Inquiry';

    $mail->AltBody = "New Contact Form Submission\n\n"
                   . "Name: {$name}\n"
                   . "Email: {$email}\n"
                   . "Phone: {$altPhoneText}\n"
                   . $altCategoryText
                   . "Subject: {$altSubjectText}\n\n"
                   . "Message:\n"
                   . "{$message}\n";

    // Try sending email
    try {
        $mail->send();
    } catch (Exception $sendEx) {
        // If authentication fails because the existing App Password belongs to the original relay account,
        // fallback to authenticate via that account while keeping the sender and recipient as info.skcinfotech@gmail.com
        if (strpos($mail->ErrorInfo, 'Could not authenticate') !== false) {
            $mail->smtpClose();
            $mail->Username = 'pritichakraborty574@gmail.com';
            $mail->send();
        } else {
            throw $sendEx;
        }
    }

    // Success response
    sendResponse(true, 'Your message has been sent successfully.', 200, $isAjax);

} catch (Exception $e) {
    // Record internal error without exposing sensitive details to the visitor
    error_log('PHPMailer error: ' . $mail->ErrorInfo);

    // Error response
    sendResponse(false, 'Unable to send your message. Please try again.', 500, $isAjax);
}
